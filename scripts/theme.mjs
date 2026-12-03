#!/usr/bin/env node
/**
 * Builds the theme for wordpress.org/try/, and runs it in a local WordPress.
 *
 *   node scripts/theme.mjs build   The theme, in build/wporg-try/.
 *   node scripts/theme.mjs setup   Fetches wordpress.org's parent theme and mu-plugins into env/wporg/.
 *   node scripts/theme.mjs wp      Builds the theme and serves it at http://127.0.0.1:9400.
 *
 * The theme is theme/ plus the block: its PHP (src/block/index.php), its script and
 * styles built for WordPress, which provides React, and the demo's files from public/.
 */
import { spawn, spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, rmSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const THEME = join(ROOT, "build/wporg-try");
const WPORG = join(ROOT, "env/wporg");

/** What the theme needs from wordpress.org: each repository's `build` branch is what its servers run. */
const wporgRepos = ["wporg-parent-2021", "wporg-mu-plugins"];

/** The demo's files the theme carries, in `assets/`, where the block looks for them (src/block/index.php). */
const assetFolders = ["demo", "release-art", "avatar"];

function run(command, args, options = {}) {
  const { status } = spawnSync(command, args, { cwd: ROOT, stdio: "inherit", ...options });
  if (status !== 0) process.exit(status ?? 1);
}

function build() {
  rmSync(THEME, { recursive: true, force: true });
  cpSync(join(ROOT, "theme"), THEME, { recursive: true });
  // The block registers itself from ../../build/try-wordpress, as wordpress.org's blocks do.
  mkdirSync(join(THEME, "src/block"), { recursive: true });
  cpSync(join(ROOT, "src/block/index.php"), join(THEME, "src/block/index.php"));
  run(join(ROOT, "node_modules/.bin/wp-scripts"), [
    "build",
    "--webpack-src-dir=src/block",
    `--output-path=${join(THEME, "build/try-wordpress")}`,
  ]);
  // The build also writes a mirrored stylesheet, which WordPress would use on right-to-left
  // sites. It would swap the dock's left and right spots, which are sides of the screen
  // (the dock lands where it's dropped), so those sites get the one stylesheet too.
  rmSync(join(THEME, "build/try-wordpress/view-rtl.css"), { force: true });
  for (const folder of assetFolders) {
    cpSync(join(ROOT, "public", folder), join(THEME, "assets", folder), { recursive: true });
  }
  console.log(`\nBuilt the theme in ${THEME}`);
}

function setup() {
  mkdirSync(WPORG, { recursive: true });
  for (const repo of wporgRepos) {
    const folder = join(WPORG, repo);
    if (existsSync(folder)) {
      // Not a pull: each upstream build replaces the branch's history, which wouldn't merge.
      run("git", ["-C", folder, "fetch", "--quiet", "--depth", "1", "origin", "build"]);
      run("git", ["-C", folder, "reset", "--quiet", "--hard", "FETCH_HEAD"]);
    } else {
      run("git", [
        "clone",
        "--quiet",
        "--depth",
        "1",
        "--branch",
        "build",
        `https://github.com/WordPress/${repo}.git`,
        folder,
      ]);
    }
    console.log(`Fetched ${repo}`);
  }
}

function wp() {
  const missing = wporgRepos.filter((repo) => !existsSync(join(WPORG, repo)));
  if (missing.length) {
    console.error(`Missing ${missing.join(" and ")}. Run \`npm run setup:wp\` first.`);
    process.exit(1);
  }
  build();
  const themes = "/wordpress/wp-content/themes";
  const muPlugins = "/wordpress/wp-content/mu-plugins";
  const server = spawn(
    "npx",
    [
      "@wp-playground/cli@latest",
      "server",
      `--mount=${THEME}:${themes}/wporg-try`,
      `--mount=${join(WPORG, "wporg-parent-2021")}:${themes}/wporg-parent-2021`,
      `--mount=${join(WPORG, "wporg-mu-plugins")}:${muPlugins}/wporg-mu-plugins`,
      `--mount=${join(ROOT, "env/0-sandbox.php")}:${muPlugins}/0-sandbox.php`,
      `--blueprint=${join(ROOT, "env/blueprint.json")}`,
      ...process.argv.slice(3),
    ],
    { cwd: ROOT, stdio: "inherit" },
  );
  server.on("exit", (code) => process.exit(code ?? 0));
  for (const signal of ["SIGINT", "SIGTERM"]) process.on(signal, () => server.kill(signal));
}

const command = process.argv[2];
if (command === "build") build();
else if (command === "setup") setup();
else if (command === "wp") wp();
else {
  console.error("Usage: node scripts/theme.mjs <build|setup|wp>");
  process.exit(1);
}
