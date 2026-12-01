"use client";

import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import type { PlaygroundClient } from "@wp-playground/client";
import {
  DEFAULT_BLUEPRINT_ID,
  DEFAULT_VERSIONS,
  getBlueprint,
  getRequestedBlueprintId,
  getRequestedVersions,
  isPlainWordPress,
  tryBlueprints,
} from "./blueprint";
import { getBrowserSupport } from "./browser-support";
import { FloatingDock } from "./controls/FloatingDock";
import { MOVE_HINT_ID } from "./controls/useDockPosition";
import { getActivePath, type TryControls } from "./destinations";
import { PlaygroundFrame, type BootStatus } from "./PlaygroundFrame";
import { SitesModal } from "./SitesModal";
import { ResetModal } from "./ResetModal";
import { UnsupportedNotice } from "./UnsupportedNotice";
import { WelcomeModal } from "./WelcomeModal";

/** The running WordPress's version ("7.1.2"), read from wp-includes/version.php. */
async function getWordPressVersion(client: PlaygroundClient): Promise<string | null> {
  const source = await client.readFileAsText("/wordpress/wp-includes/version.php");
  return source.match(/\$wp_version\s*=\s*'([^']+)'/)?.[1] ?? null;
}

const noSubscribe = () => () => {};

/** Full-screen "Try WordPress" experience: a live Playground with floating controls on top. */
export function TryWordPress() {
  // Which blueprint is running, and a counter that remounts Playground for a fresh boot.
  const [run, setRun] = useState(() => ({
    // The site asked for with ?site=. Nothing rendered on the server depends on it.
    blueprintId: typeof window === "undefined" ? DEFAULT_BLUEPRINT_ID : getRequestedBlueprintId(window.location.search),
    session: 0,
  }));
  // Whether this browser can run Playground: `null` while prerendering, when there's no browser to ask.
  const support = useSyncExternalStore(noSubscribe, getBrowserSupport, () => null);
  const [client, setClient] = useState<PlaygroundClient | null>(null);
  const [status, setStatus] = useState<BootStatus>({ progress: 0, caption: "Starting WordPress" });
  const [path, setPath] = useState("");
  // Why the boot failed, and the WordPress version asked for with ?wp= (null for the default).
  const [error, setError] = useState<{ message: string; wp: string | null } | null>(null);
  const [welcome, setWelcome] = useState<"pending" | "open" | "seen">("pending");
  const [confirmingReset, setConfirmingReset] = useState(false);
  const [choosingSite, setChoosingSite] = useState(false);
  const [wpVersion, setWpVersion] = useState<string | null>(null);

  // Fetch and decode the site switcher's pictures up front, so they're there the moment it opens.
  useEffect(() => {
    const pictures = tryBlueprints.map((site) => {
      const picture = new Image();
      picture.src = site.preview;
      picture.decode().catch(() => {});
      return picture;
    });
    // Holding on to them keeps them decoded until the page goes away.
    return () => void pictures.splice(0);
  }, []);

  /** Boots a fresh site from `blueprintId`, or from the current blueprint when omitted. */
  const boot = useCallback((blueprintId?: string) => {
    setClient(null);
    setPath("");
    setError(null);
    setStatus({ progress: 0, caption: "Starting a fresh site" });
    setRun((r) => ({ blueprintId: blueprintId ?? r.blueprintId, session: r.session + 1 }));
  }, []);
  const reset = useCallback(() => boot(), [boot]);
  /** Drops ?wp= from the URL and boots the latest release instead. */
  const bootLatest = useCallback(() => {
    const url = new URL(window.location.href);
    url.searchParams.delete("wp");
    window.history.replaceState(null, "", url);
    boot();
  }, [boot]);

  const onReady = useCallback((c: PlaygroundClient) => {
    // Read the version the welcome shows (a quick file read) before marking the site
    // ready, so the dock can't open another dialog before the welcome appears.
    getWordPressVersion(c)
      .then(setWpVersion, () => setWpVersion(null))
      .finally(() => {
        // The client is a callable Comlink proxy; wrap it so React doesn't treat it as an updater.
        setClient(() => c);
        setWelcome((w) => (w === "pending" ? "open" : w));
      });
  }, []);

  const onError = useCallback((e: unknown) => {
    console.error(e);
    // ?wp= accepts any release number, so a version that doesn't exist fails here.
    const { wp } = getRequestedVersions(window.location.search);
    setError(
      wp === DEFAULT_VERSIONS.wp
        ? { message: "WordPress couldn't start in this browser.", wp: null }
        : { message: `WordPress ${wp} couldn't start. It may not be a version that can run here.`, wp },
    );
  }, []);

  const closeWelcome = useCallback(() => setWelcome("seen"), []);
  const pickSiteFromWelcome = useCallback(() => {
    setWelcome("seen");
    setChoosingSite(true);
  }, []);
  const cancelReset = useCallback(() => setConfirmingReset(false), []);
  const confirmReset = useCallback(() => {
    setConfirmingReset(false);
    reset();
  }, [reset]);
  const cancelSwitch = useCallback(() => setChoosingSite(false), []);
  /** Boots another site, and keeps it in the URL (as ?site=) so a reload or a shared link lands in it. */
  const switchSite = useCallback(
    (blueprintId: string) => {
      setChoosingSite(false);
      const url = new URL(window.location.href);
      if (blueprintId === DEFAULT_BLUEPRINT_ID) url.searchParams.delete("site");
      else url.searchParams.set("site", blueprintId);
      window.history.replaceState(null, "", url);
      boot(blueprintId);
    },
    [boot],
  );
  const goTo = useCallback((p: string) => void client?.goTo(p), [client]);

  const controls: TryControls = {
    ready: !!client,
    activePath: getActivePath(path),
    goTo,
    // The dock asks first; "Try again" after a failed boot resets straight away.
    reset: () => setConfirmingReset(true),
    switchSite: () => setChoosingSite(true),
    showWelcome: () => setWelcome("open"),
  };

  // An in-app browser would sit on the loader forever; say so, and offer a way out.
  if (support && support !== "ok") return <UnsupportedNotice support={support} />;

  return (
    <div className="try">
      <h1 className="screen-reader-text">Try WordPress</h1>
      <FloatingDock {...controls} />
      <p id={MOVE_HINT_ID} hidden>
        Hold Shift and press an arrow key to move these controls.
      </p>

      {/* Tells screen readers when a fresh site starts loading and when it's ready; the loader is for the eyes. */}
      <p className="screen-reader-text" role="status">
        {error ? "" : client ? "Your WordPress playground is ready." : "Setting up your WordPress playground."}
      </p>

      <main className="try-stage">
        {/* Not until the browser is known to be able to run it. */}
        {support === "ok" && (
          <PlaygroundFrame
            key={`${run.blueprintId}:${run.session}`}
            blueprintId={run.blueprintId}
            onProgress={setStatus}
            onReady={onReady}
            onNavigate={setPath}
            onError={onError}
          />
        )}
        {!client && (
          <div className="try-loader">
            {error ? (
              <>
                <p className="try-loader__title" role="alert">
                  {error.message}
                </p>
                <div className="wp-block-buttons">
                  {error.wp && (
                    <div className="wp-block-button">
                      <button type="button" className="wp-block-button__link wp-element-button" onClick={bootLatest}>
                        Use the latest version
                      </button>
                    </div>
                  )}
                  <div className={`wp-block-button${error.wp ? " is-style-outline" : ""}`}>
                    <button type="button" className="wp-block-button__link wp-element-button" onClick={reset}>
                      Try again
                    </button>
                  </div>
                </div>
              </>
            ) : (
              <>
                <p id="try-loader-title" className="try-loader__title">
                  Setting up your WordPress playground
                </p>
                <div
                  className="try-loader__bar"
                  role="progressbar"
                  aria-labelledby="try-loader-title"
                  aria-valuetext={status.caption}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={Math.round(status.progress)}
                >
                  <span style={{ width: `${Math.max(status.progress, 3)}%` }} />
                </div>
                <p className="try-loader__caption">{status.caption}</p>
              </>
            )}
          </div>
        )}
      </main>

      <WelcomeModal
        open={welcome === "open" && !!client}
        onClose={closeWelcome}
        version={wpVersion}
        // Read once the site is up, so in the browser. A release too old for the theme has no demo to name.
        running={
          client && !isPlainWordPress(run.blueprintId, getRequestedVersions(window.location.search))
            ? getBlueprint(run.blueprintId).running
            : null
        }
        onPickSite={pickSiteFromWelcome}
      />
      <SitesModal open={choosingSite} currentId={run.blueprintId} onCancel={cancelSwitch} onSwitch={switchSite} />
      <ResetModal open={confirmingReset} onCancel={cancelReset} onConfirm={confirmReset} />
    </div>
  );
}
