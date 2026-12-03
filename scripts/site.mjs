#!/usr/bin/env node
/**
 * Builds trywp.now, the static site that hosts the Try WordPress block outside WordPress.
 *
 *   node scripts/site.mjs build   The site, in out/.
 *   node scripts/site.mjs dev     Rebuilds on changes, and serves it at http://localhost:3000.
 *   node scripts/site.mjs serve   Serves a finished build.
 *
 * WordPress gives the block React, wordpress.org's styles and a page to sit in. Here,
 * React is bundled into the block's script (out/_app/), the styles are the copies
 * vendored in public/wporg/, and the two pages below stand in for the WordPress pages.
 */
import { spawn, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { dirname, extname, join, normalize, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const OUT = join(ROOT, "out");
const APP = join(OUT, "_app");
const PUBLIC = join(ROOT, "public");
const PORT = Number(process.env.PORT) || 3000;

/** wordpress.org's stylesheets, in the order its pages load them (see scripts/vendor-wporg.py). */
const wporgStyles = JSON.parse(readFileSync(join(ROOT, "src/wporg-styles.json"), "utf8"));

/** wordpress.org's body classes, so its global styles and design tokens apply. */
const BODY_CLASS =
  "wp-singular page-template page-template-page-download page wp-embed-responsive wp-theme-wporg-parent-2021 wp-child-theme-wporg-main-2022";

const pages = [
  {
    file: "index.html",
    view: "try",
    title: "Try WordPress",
    description: "Explore a live WordPress site right in your browser. No sign-up, no hosting.",
  },
  { file: "preview/index.html", view: "preview", title: "Preview – Try WordPress" },
];

const escape = (text) => text.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");

/**
 * A page holding the element the block's render callback outputs in WordPress (src/block/index.php),
 * inside the wrapper WordPress puts around a page's blocks, which wordpress.org's styles look for.
 */
function page({ view, title, description }, version) {
  const built = (file) => `/_app/${file}${version ? `?v=${version}` : ""}`;
  return `<!doctype html>
<html lang="en-US">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escape(title)}</title>
${description ? `<meta name="description" content="${escape(description)}">\n` : ""}<link rel="icon" href="/favicon.ico" sizes="any">
<link rel="icon" href="/icon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/apple-icon.png">
${wporgStyles.map((href) => `<link rel="stylesheet" href="${href}">`).join("\n")}
<link rel="stylesheet" href="${built("view.css")}">
<script defer src="${built("view.js")}"></script>
</head>
<body class="${BODY_CLASS}">
<div class="wp-site-blocks">
<div class="wp-block-wporg-try-wordpress" data-view="${view}" data-assets-url="/" data-preview-url="/preview/" data-home-url="/">
<noscript>Try WordPress runs in your browser, and needs JavaScript to do it.</noscript>
</div>
</div>
</body>
</html>
`;
}

function writePages(version) {
  for (const entry of pages) {
    const file = join(OUT, entry.file);
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, page(entry, version));
  }
}

/** wp-scripts, bundling React and the rest instead of leaving them for WordPress to provide. */
function wpScripts(command) {
  const bin = join(ROOT, "node_modules/.bin/wp-scripts");
  const args = [command, "view=./src/block/view.tsx", `--output-path=${APP}`];
  return { bin, args, options: { cwd: ROOT, stdio: "inherit", env: { ...process.env, WP_NO_EXTERNALS: "true" } } };
}

/** The build also leaves what only WordPress reads (block.json, PHP); the site needs just the scripts and styles. */
function trimApp() {
  for (const name of readdirSync(APP)) {
    // Nor the mirrored stylesheet for right-to-left sites, which the pages don't load.
    if (!/\.(js|css|map|txt)$/.test(name) || name.endsWith("-rtl.css")) rmSync(join(APP, name), { recursive: true, force: true });
  }
}

function build() {
  rmSync(OUT, { recursive: true, force: true });
  const { bin, args, options } = wpScripts("build");
  const { status } = spawnSync(bin, args, options);
  if (status !== 0) process.exit(status ?? 1);
  trimApp();
  cpSync(PUBLIC, OUT, { recursive: true });
  // A new address for the script and styles whenever they change, so browsers don't hold on to old ones.
  const hash = createHash("sha256");
  for (const name of ["view.js", "view.css"]) hash.update(readFileSync(join(APP, name)));
  writePages(hash.digest("hex").slice(0, 10));
  console.log(`\nBuilt trywp.now in ${OUT}`);
}

const types = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json",
  ".map": "application/json",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
  ".woff": "font/woff",
  ".xml": "application/xml",
  ".zip": "application/zip",
};

/** Serves out/. Folders in `first` are looked in before it, so their files win over copies a build left there. */
function serve(first = []) {
  const find = (path) => {
    for (const folder of [...first, OUT]) {
      const file = normalize(join(folder, path));
      if (!file.startsWith(folder)) continue;
      for (const candidate of [file, join(file, "index.html")]) {
        if (existsSync(candidate) && statSync(candidate).isFile()) return candidate;
      }
    }
    return null;
  };
  createServer((request, response) => {
    const path = decodeURIComponent(new URL(request.url, "http://localhost").pathname);
    const file = find(path);
    if (!file) {
      response.writeHead(404, { "content-type": "text/plain" }).end("Not found");
      return;
    }
    response.writeHead(200, {
      "content-type": types[extname(file)] ?? "application/octet-stream",
      "cache-control": "no-store",
    });
    response.end(readFileSync(file));
  }).listen(PORT, () => console.log(`Try WordPress is at http://localhost:${PORT}`));
}

function dev() {
  mkdirSync(OUT, { recursive: true });
  writePages(null);
  const { bin, args, options } = wpScripts("start");
  const watcher = spawn(bin, args, options);
  watcher.on("exit", (code) => process.exit(code ?? 0));
  for (const signal of ["SIGINT", "SIGTERM"]) process.on(signal, () => watcher.kill(signal));
  // public/ is served in place, ahead of any copies an earlier build left in out/, so
  // changes to the demo's files show without a rebuild.
  serve([PUBLIC]);
}

const command = process.argv[2];
if (command === "build") build();
else if (command === "dev") dev();
else if (command === "serve") serve();
else {
  console.error("Usage: node scripts/site.mjs <build|dev|serve>");
  process.exit(1);
}
