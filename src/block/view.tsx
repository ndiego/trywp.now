/**
 * Starts Try WordPress in the block's element: the demo, or the page that shows its
 * previews (`data-view="preview"`). The element's other data attributes say where the
 * hosting page keeps things (see ../components/try/config.ts).
 */
import { createRoot } from "@wordpress/element";
import { setTryConfig } from "../components/try/config";
import { TryPreview } from "../components/try/TryPreview";
import { TryWordPress } from "../components/try/TryWordPress";
import "../components/try/try.css";

function start() {
  const element = document.querySelector<HTMLElement>(".wp-block-wporg-try-wordpress");
  if (!element) return;
  const { view, assetsUrl, previewUrl, homeUrl } = element.dataset;
  setTryConfig({ assetsUrl, previewUrl, homeUrl });
  createRoot(element).render(view === "preview" ? <TryPreview /> : <TryWordPress />);
}

if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
else start();
