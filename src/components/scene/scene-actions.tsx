"use client";

import { createContext, useContext, type ReactNode } from "react";
import type { StopId } from "@/content/scene";
import type { PanelHash } from "@/lib/alley-location";

export const SceneActions = createContext<{
  availableStop: StopId | null;
  open: (hash: PanelHash, trigger: HTMLButtonElement) => void;
} | null>(null);

export function focusStopLink(stop: StopId) {
  const href = stop === "entrance" ? "#content" : `#${stop}`;
  document.querySelector<HTMLElement>(`.hud-nav a[href="${href}"]`)?.focus({ preventScroll: true });
}

export function SceneButton({
  stop,
  hash,
  children,
  className,
}: {
  stop: StopId;
  hash: PanelHash;
  children: ReactNode;
  className: string;
}) {
  const actions = useContext(SceneActions);
  if (actions?.availableStop !== stop) return null;
  return (
    <button type="button" className={className} onClick={(event) => actions.open(hash, event.currentTarget)}>
      {children}
    </button>
  );
}
