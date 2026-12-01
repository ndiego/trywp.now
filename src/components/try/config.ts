/**
 * Where the page that hosts Try WordPress keeps things. On trywp.now everything sits at
 * the site's root; inside WordPress the block's render callback says where they are
 * (see src/block/index.php). `src/block/view.tsx` sets this before anything renders.
 */
export type TryConfig = {
  /** The folder holding public/'s files (demo/, release-art/, avatar/), without a trailing slash. */
  assetsUrl: string;
  /** The page that shows previews (see preview-tabs.ts). */
  previewUrl: string;
  /** The page that runs the demo. */
  homeUrl: string;
};

let config: TryConfig | null = null;

const absolute = (url: string) => new URL(url, window.location.href).href;

/** Missing values fall back to a site that has it all at its root, like trywp.now. */
export function setTryConfig(given: Partial<Record<keyof TryConfig, string | undefined>>) {
  config = {
    assetsUrl: absolute(given.assetsUrl || "/").replace(/\/+$/, ""),
    previewUrl: absolute(given.previewUrl || "/preview/"),
    homeUrl: absolute(given.homeUrl || "/"),
  };
}

export function getTryConfig(): TryConfig {
  if (!config) setTryConfig({});
  return config!;
}

/** The address of a file in public/, given its path there ("/demo/ipsum/preview.jpg"). */
export function asset(path: string): string {
  return `${getTryConfig().assetsUrl}/${path.replace(/^\/+/, "")}`;
}
