"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { name, type Dictionary, type Locale } from "@/content/portfolio";
import type { StopId } from "@/content/scene";
import { progressForStop } from "@/lib/alley-engine";
import { panelFromLocation, panelStopHash, stopFromHash, type PanelHash } from "@/lib/alley-location";
import { pushHistoryState, replaceHistoryState } from "@/lib/app-history";
import { isRegularClick } from "@/lib/is-regular-click";
import { notifyHashChange, useHash } from "@/lib/use-hash";
import { useInputModality } from "@/lib/use-input-modality";
import { useReadingMode } from "@/lib/use-reading-mode";
import { useReducedMotion } from "@/lib/use-reduced-motion";
import Hud from "./hud";
import { AboutDetails, ContactLinks, ExperienceDetails } from "./chapter-panels";
import LocaleLinks from "./locale-links";
import PanelSurface, { type PanelOrigin } from "./panels/panel-surface";
import ReadingMode from "./reading-mode";
import { focusStopLink, SceneActions } from "./scene/scene-actions";
import Stage from "./scene/stage";

export default function Alley({
  locale,
  copy,
  year,
  children,
}: {
  locale: Locale;
  copy: Dictionary;
  year: number;
  children: ReactNode;
}) {
  const reduced = useReducedMotion();
  const [preference, setPreference] = useReadingMode();
  const reading = reduced || preference === "reading";
  useInputModality();

  // La URL conserva la parada navegable; el HUD sigue la fachada en escena.
  const hash = useHash();
  const activeStop = stopFromHash(hash) ?? "entrance";
  const panelHash = panelFromLocation(hash);
  const suffix = panelHash ?? (activeStop === "entrance" ? "" : `#${activeStop}`);
  const panelTone = panelHash?.startsWith("#experience/")
    ? "experience"
    : panelHash === "#contact/details"
      ? "contact"
      : "about";
  const [facade, setFacade] = useState<{ visible: StopId | null; last: StopId | null }>({
    visible: "entrance",
    last: null,
  });
  const hudStop = reading || panelHash ? activeStop : (facade.last ?? activeStop);
  const panelOrigin = useRef<PanelOrigin | null>(null);
  const previousPanel = useRef<PanelHash | null>(null);

  const barRef = useRef<HTMLDivElement>(null);
  const activeStopRef = useRef(activeStop);
  const mounted = useRef(false);
  const previousReading = useRef(reading);

  useEffect(() => {
    activeStopRef.current = activeStop;
  }, [activeStop]);

  /**
   * Salto programático instantáneo. El suavizado visual lo hace el ticker del
   * escenario; un scroll animado del navegador pasaría por paradas intermedias
   * y ensuciaría el hash activo.
   */
  const scrollToStop = useCallback(
    (stop: StopId, moveFocus = false) => {
      if (reading) {
        if (stop === "entrance") {
          window.scrollTo({ top: 0, behavior: "auto" });
          if (moveFocus) document.querySelector<HTMLElement>(".reading-name")?.focus({ preventScroll: true });
          return;
        }
        const detail = panelFromLocation(window.location.hash);
        const detailId = detail && stopFromHash(detail) === stop ? detail.slice(1) : undefined;
        const target = detailId ?? (moveFocus ? `${stop}/details` : stop);
        const element = document.getElementById(target);
        element?.scrollIntoView({ behavior: "auto", block: "start" });
        if (moveFocus) element?.focus({ preventScroll: true });
        return;
      }

      const stage = document.getElementById("alley-stage");
      if (!stage) return;
      const top = stage.getBoundingClientRect().top + window.scrollY;
      const travel = Math.max(1, stage.offsetHeight - window.innerHeight);
      const progress = stop === "entrance" ? 0 : progressForStop(stop);
      window.scrollTo({ top: top + progress * travel, behavior: "auto" });
    },
    [reading],
  );

  const writeHash = useCallback((stop: StopId, mode: "push" | "replace") => {
    const currentStop = stopFromHash(window.location.hash);
    // Un detalle como `#experience/<id>` resuelve a la misma parada: no lo pisamos.
    if (currentStop === stop && window.location.hash) return;

    const nextUrl = stop === "entrance" ? window.location.pathname : `${window.location.pathname}#${stop}`;
    const currentUrl = `${window.location.pathname}${window.location.hash}`;
    if (nextUrl === currentUrl) return;

    if (mode === "push") pushHistoryState(nextUrl);
    else replaceHistoryState(nextUrl);
    notifyHashChange();
  }, []);

  const navigate = useCallback(
    (stop: StopId) => {
      writeHash(stop, "push");
      scrollToStop(stop, true);
    },
    [scrollToStop, writeHash],
  );

  const handleStopChange = useCallback(
    (stop: StopId) => {
      if (panelFromLocation(window.location.hash)) return;
      writeHash(stop, "replace");
    },
    [writeHash],
  );

  const handleFacadeChange = useCallback((next: StopId | null) => {
    const focused = document.activeElement;
    if (focused instanceof HTMLElement && focused.classList.contains("facade-plaque")) {
      const stop = stopFromHash(`#${focused.closest<HTMLElement>("[data-stop]")?.dataset.stop ?? ""}`);
      if (stop && stop !== next) focusStopLink(stop);
    }
    setFacade((previous) => ({ visible: next, last: next ?? previous.last }));
  }, []);

  useEffect(() => {
    const hashStop = stopFromHash(window.location.hash);

    if (!mounted.current) {
      mounted.current = true;
      previousReading.current = reading;
      // Sin hash respetamos la restauración del navegador.
      if (hashStop) scrollToStop(hashStop);
    } else if (previousReading.current !== reading) {
      previousReading.current = reading;
      scrollToStop(hashStop ?? activeStopRef.current);
    }
  }, [reading, scrollToStop]);

  useEffect(() => {
    const followHistory = () => {
      const next = stopFromHash(window.location.hash) ?? "entrance";
      scrollToStop(next);
    };

    window.addEventListener("popstate", followHistory);
    window.addEventListener("hashchange", followHistory);
    return () => {
      window.removeEventListener("popstate", followHistory);
      window.removeEventListener("hashchange", followHistory);
    };
  }, [scrollToStop]);

  useEffect(() => {
    const closed = previousPanel.current;
    previousPanel.current = panelHash;
    if (!closed || panelHash || reading) return;
    // Fragment history traversal can clear the focus restored by the overlay.
    const frame = window.requestAnimationFrame(() => {
      const origin = panelOrigin.current;
      if (origin?.hash === closed && origin.trigger.isConnected && origin.trigger.getClientRects().length) {
        origin.trigger.focus({ preventScroll: true });
      } else {
        focusStopLink(stopFromHash(closed) ?? activeStop);
      }
    });
    return () => window.cancelAnimationFrame(frame);
  }, [activeStop, panelHash, reading]);

  const openPanel = useCallback(
    (next: PanelHash, trigger: HTMLElement, jumpToStop = false) => {
      const stop = stopFromHash(next);
      if (!stop || reading) return;
      panelOrigin.current = { hash: next, trigger };
      const locationHash = window.location.hash;
      if (locationHash !== next) {
        if (!panelFromLocation(locationHash) && stopFromHash(locationHash) !== stop) {
          replaceHistoryState(`#${stop}`);
        }
        pushHistoryState(next);
        notifyHashChange();
      }
      if (jumpToStop) scrollToStop(stop);
    },
    [reading, scrollToStop],
  );

  const dismissPanel = useCallback(() => {
    const current = panelFromLocation(window.location.hash);
    if (!current) return;
    replaceHistoryState(panelStopHash(current));
    notifyHashChange();
  }, []);

  const toggleReading = useCallback(() => {
    if (reduced) return;
    setPreference(reading ? "scene" : "reading");
  }, [reading, reduced, setPreference]);

  return (
    <>
      <a
        className="skip-link"
        href="#content"
        onClick={(event) => {
          if (!isRegularClick(event)) return;
          event.preventDefault();
          if (!reading) {
            openPanel("#about/details", event.currentTarget, true);
          } else {
            navigate("about");
          }
        }}
      >
        {copy.skipToContent}
      </a>

      <Hud
        locale={locale}
        copy={copy}
        activeStop={hudStop}
        suffix={suffix}
        reading={reading}
        reduced={reduced}
        barRef={barRef}
        onNavigate={navigate}
        onToggleReading={toggleReading}
      />

      <main id="content" tabIndex={-1} data-active-stop={activeStop} data-mode={reading ? "reading" : "scene"}>
        {reading ? (
          <ReadingMode copy={copy} />
        ) : (
          <>
            <h1 className="scene-heading sr-only">{name}</h1>
            <SceneActions.Provider value={{ availableStop: facade.visible, open: openPanel }}>
              <Stage
                scrollHint={copy.scrollHint}
                petLabel={copy.petCat}
                petFeedback={copy.catFeedback}
                activeStop={activeStop}
                facadeStop={facade.visible}
                barRef={barRef}
                onStopChange={handleStopChange}
                onFacadeChange={handleFacadeChange}
              >
                {children}
              </Stage>
            </SceneActions.Provider>
            <noscript className="reading-fallback">
              <ReadingMode copy={copy} />
            </noscript>
            {panelHash && (
              <PanelSurface
                hash={panelHash}
                title={panelTone === "about" ? copy.headline : copy.labels[panelTone]}
                tone={panelTone}
                close={copy.scene.close}
                languageLinks={<LocaleLinks locale={locale} suffix={suffix} label={copy.language} />}
                originRef={panelOrigin}
                onClose={dismissPanel}
              >
                {panelTone === "experience" ? (
                  <ExperienceDetails copy={copy} inDialog />
                ) : panelTone === "contact" ? (
                  <>
                    <p className="chapter-project-copy">{copy.contactIntro}</p>
                    <ContactLinks variant="booth" />
                  </>
                ) : (
                  <AboutDetails copy={copy} />
                )}
              </PanelSurface>
            )}
          </>
        )}
      </main>
      <footer className="portfolio-footer">
        {name} · <time dateTime={String(year)}>{year}</time>
      </footer>
    </>
  );
}
