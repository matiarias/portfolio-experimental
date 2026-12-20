"use client";

import { createContext, useContext, useLayoutEffect, useRef, type ReactNode } from "react";
import type { StopId } from "@/content/scene";
import type { PanelHash } from "@/lib/alley-location";

export const SceneActions = createContext<{
  availableStop: StopId | null;
  open: (hash: PanelHash, trigger: HTMLButtonElement) => void;
  releaseHotspotFocus: (stop: StopId, control: HTMLButtonElement) => void;
} | null>(null);

export function focusStopLink(stop: StopId) {
  document.querySelector<HTMLElement>(`.hud-nav a[href="#${stop}"]`)?.focus({ preventScroll: true });
}

export function SceneHotspots({ stop, children }: { stop: StopId; children: ReactNode }) {
  const actions = useContext(SceneActions);
  const active = actions?.availableStop === stop;
  const releaseHotspotFocus = actions?.releaseHotspotFocus;
  const groupRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const group = groupRef.current;
    const viewport = group?.closest(".alley-stage-viewport");
    if (!active || !group || !viewport) return;

    const buttons = [...group.querySelectorAll("button")];
    function setVisible(button: HTMLButtonElement, visible: boolean) {
      if (!visible && document.activeElement === button) releaseHotspotFocus?.(stop, button);
      button.disabled = !visible;
      if (visible) button.removeAttribute("aria-hidden");
      else button.setAttribute("aria-hidden", "true");
    }

    const visibleThreshold = 0.999;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const button = entry.target as HTMLButtonElement;
          const visible = entry.isIntersecting && entry.intersectionRatio >= visibleThreshold;
          setVisible(button, visible);
        }
      },
      { root: viewport, threshold: [visibleThreshold] },
    );

    // Make an already visible control usable before the first observer callback.
    const bounds = viewport.getBoundingClientRect();
    buttons.forEach((button) => {
      const rect = button.getBoundingClientRect();
      setVisible(
        button,
        rect.width > 0 &&
          rect.height > 0 &&
          rect.left >= bounds.left &&
          rect.right <= bounds.right &&
          rect.top >= bounds.top &&
          rect.bottom <= bounds.bottom,
      );
      observer.observe(button);
    });
    return () => {
      observer.disconnect();
      buttons.forEach((button) => setVisible(button, false));
    };
  }, [active, stop, releaseHotspotFocus]);

  return (
    <div className="scene-hotspots" hidden={!active} ref={groupRef}>
      {children}
    </div>
  );
}

export function SceneButton({
  hash,
  children,
  className,
  label,
}: {
  hash: PanelHash;
  children: ReactNode;
  className: string;
  label: string;
}) {
  const actions = useContext(SceneActions);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const open = actions?.open;
  useLayoutEffect(() => {
    const button = buttonRef.current;
    if (!button || !open) return;

    // A tap during inertial scrolling may end without a compatibility click.
    // Leave scrolling, pinch gestures and cancelled touches to the browser.
    let start: Touch | undefined;
    const cancel = () => {
      start = undefined;
    };
    const begin = (event: TouchEvent) => {
      start = event.touches.length === 1 ? event.touches[0] : undefined;
    };
    const move = (event: TouchEvent) => {
      if (!start) return;
      const point = event.touches[0];
      if (event.touches.length !== 1 || Math.hypot(point.clientX - start.clientX, point.clientY - start.clientY) > 10) {
        cancel();
      }
    };
    const finish = (event: TouchEvent) => {
      const first = start;
      cancel();
      if (!first || event.touches.length || button.disabled || !event.cancelable || event.defaultPrevented) return;
      const point = event.changedTouches[0];
      if (!point || point.identifier !== first.identifier) return;
      if (Math.hypot(point.clientX - first.clientX, point.clientY - first.clientY) > 10) return;
      if (!button.contains(document.elementFromPoint(point.clientX, point.clientY))) return;
      // Suppress only this tap's synthetic click so it cannot reach the open dialog.
      event.preventDefault();
      open(hash, button);
    };
    button.addEventListener("touchstart", begin, { passive: true });
    button.addEventListener("touchmove", move, { passive: true });
    button.addEventListener("touchcancel", cancel);
    button.addEventListener("touchend", finish, { passive: false });
    return () => {
      button.removeEventListener("touchstart", begin);
      button.removeEventListener("touchmove", move);
      button.removeEventListener("touchcancel", cancel);
      button.removeEventListener("touchend", finish);
    };
  }, [hash, open]);
  return (
    <button
      ref={buttonRef}
      type="button"
      className={className}
      aria-label={label}
      aria-haspopup="dialog"
      aria-hidden="true"
      onClick={(event) => actions?.open(hash, event.currentTarget)}
    >
      {children}
    </button>
  );
}
