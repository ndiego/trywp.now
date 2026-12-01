import { useEffect, useState } from "react";
import { getTryConfig } from "./config";
import { Icon } from "./icons";
import { getPreviewSrc } from "./preview-tabs";

/** How long an empty tab waits for WordPress to send its preview before giving up. */
const PREVIEW_WAIT_MS = 15_000;

/** What to say when there's no preview to show. The `accent` word is set in the heading's italic. */
const notices = {
  /** Someone came here directly, not from WordPress. */
  direct: {
    heading: "Howdy! There's nothing to preview",
    accent: "yet",
    body: "This page shows previews from a WordPress site running in your browser. Start one and you'll have a real site to explore in a few seconds, with nothing to sign up for or install.",
    action: "Try WordPress",
  },
  /** WordPress opened the tab but its preview never arrived. */
  lost: {
    heading: "This preview got",
    accent: "lost",
    body: "It never arrived from your site. Go back to the tab your site is running in and try the preview again, or start a fresh site here.",
    action: "Start a fresh site",
  },
  /** The address isn't a page of a Playground site. */
  unavailable: {
    heading: "This preview isn't",
    accent: "available",
    body: "Previews only work for a WordPress site running in your browser, and this link doesn't lead to one. You can start a site of your own in a few seconds.",
    action: "Try WordPress",
  },
};

/**
 * A new tab for a page of the visitor's Playground site (see preview-tabs.ts). Opens
 * empty while the editor saves its preview, then WordPress points it at `?url=…`.
 * Without a preview to show, it sends the visitor to the demo instead.
 */
export function TryPreview() {
  const search = window.location.search;
  // A tab WordPress opened has an opener; one the visitor came to directly doesn't.
  const opened = window.opener !== null;
  const hasUrl = new URLSearchParams(search).has("url");
  const src = getPreviewSrc(search);
  // WordPress opened the tab and hasn't pointed it at its preview yet.
  const waiting = !hasUrl && opened;

  const [gaveUp, setGaveUp] = useState(false);
  useEffect(() => {
    if (!waiting) return;
    const timer = setTimeout(() => setGaveUp(true), PREVIEW_WAIT_MS);
    return () => clearTimeout(timer);
  }, [waiting]);

  let notice: (typeof notices)[keyof typeof notices] | null = null;
  if (!src) {
    if (hasUrl) notice = notices.unavailable;
    else if (!opened) notice = notices.direct;
    else if (gaveUp) notice = notices.lost;
  }

  return (
    <div className="try">
      <div className="try-stage">
        {src ? (
          <iframe title="WordPress preview" className="try-frame__iframe" src={src} />
        ) : notice ? (
          <main className="try-notice">
            <div className="try-notice__card">
              <span className="try-notice__logo">
                <Icon name="wordpress" size={40} />
              </span>
              <h1 className="try-heading">
                {notice.heading} <em>{notice.accent}</em>
              </h1>
              <p className="try-body">{notice.body}</p>
              <a className="try-btn" href={getTryConfig().homeUrl}>
                {notice.action}
              </a>
            </div>
          </main>
        ) : (
          // Still waiting for WordPress to send the preview.
          <div className="try-loader" role="status" aria-live="polite">
            <p className="try-loader__title">Generating preview</p>
          </div>
        )}
      </div>
    </div>
  );
}
