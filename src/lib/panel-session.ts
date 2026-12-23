import { panelFromLocation, stopFromHash, type PanelHash } from "./alley-location";

export type PanelSession =
  | { status: "idle" }
  | { status: "open"; hash: PanelHash }
  | { status: "closing"; hash: PanelHash; queued: PanelHash | null };

export type PanelCommand =
  { type: "push"; hash: PanelHash } | { type: "replace"; hash: string } | { type: "back" } | { type: "reopen" };

export type PanelEvent =
  | { type: "open"; hash: PanelHash; locationHash: string; dialogOpen: boolean }
  | {
      type: "dismiss";
      hash: PanelHash;
      locationHash: string;
      historyEntry: string | null;
      entry: string;
    }
  | { type: "location"; locationHash: string }
  | { type: "watchdog"; locationHash: string };

export type PanelResult = { state: PanelSession; commands: PanelCommand[] };

/**
 * Si el historial no completa el `back()` de un cierre, el watchdog canoniza la
 * URL con `replaceState` y recupera la apertura en cola.
 */
export const PANEL_CLOSE_WATCHDOG_MS = 700;

const IDLE: PanelSession = { status: "idle" };

export function panelStopHash(hash: PanelHash): string {
  const stop = stopFromHash(hash);
  return stop ? `#${stop}` : hash;
}

function settleLocation(state: PanelSession, locationHash: string): PanelResult {
  if (state.status === "closing") {
    // Sigue en la URL del panel descartado: el historial todavía no terminó.
    if (locationHash === state.hash) return { state, commands: [] };
    const panel = panelFromLocation(locationHash);
    if (state.queued) {
      if (panel === state.queued) {
        return { state: { status: "open", hash: state.queued }, commands: [] };
      }
      return {
        state: { status: "open", hash: state.queued },
        commands: [{ type: "push", hash: state.queued }],
      };
    }
    return panel ? { state: { status: "open", hash: panel }, commands: [] } : { state: IDLE, commands: [] };
  }

  const panel = panelFromLocation(locationHash);
  if (!panel) {
    return state.status === "idle" ? { state, commands: [] } : { state: IDLE, commands: [] };
  }
  if (state.status === "open" && state.hash === panel) {
    return { state, commands: [] };
  }
  return { state: { status: "open", hash: panel }, commands: [] };
}

function requestOpen(
  state: PanelSession,
  event: Extract<PanelEvent, { type: "open" }>,
  commands: PanelCommand[] = [],
): PanelResult {
  if (state.status === "closing") {
    if (event.locationHash === state.hash) {
      if (state.queued === event.hash) return { state, commands };
      // Un toque mientras `back()` sigue en curso no navega: queda en cola.
      return { state: { status: "closing", hash: state.hash, queued: event.hash }, commands };
    }
    // El cierre ya salió de la URL del panel; se descarta la cola vieja y se
    // resuelve la apertura nueva sobre la ubicación real.
    const settled = settleLocation({ ...state, queued: null }, event.locationHash);
    return requestOpen(settled.state, event, [...commands, ...settled.commands]);
  }

  const panelHere = panelFromLocation(event.locationHash);
  const expected = state.status === "open" ? state.hash : null;
  if (panelHere !== expected) {
    const settled = settleLocation(state, event.locationHash);
    return requestOpen(settled.state, event, [...commands, ...settled.commands]);
  }

  if (panelHere === event.hash) {
    if (!event.dialogOpen) commands.push({ type: "reopen" });
    if (state.status === "open" && state.hash === event.hash) {
      return { state, commands };
    }
    return { state: { status: "open", hash: event.hash }, commands };
  }

  commands.push({ type: "push", hash: event.hash });
  return { state: { status: "open", hash: event.hash }, commands };
}

/**
 * Máquina pura de la sesión del panel. El hash de la URL manda para deep links
 * y Back/Forward; la sesión coordina aperturas, cierres y reaperturas en cola
 * sin depender de un contador de eventos `close` del diálogo nativo.
 */
export function reducePanelSession(state: PanelSession, event: PanelEvent): PanelResult {
  switch (event.type) {
    case "open":
      return requestOpen(state, event);

    case "dismiss": {
      if (state.status === "closing") {
        // Un segundo cierre mientras el anterior sigue pendiente no encola otro
        // `back()` ni descarta una reapertura en cola.
        if (event.locationHash !== event.hash) {
          return settleLocation(state, event.locationHash);
        }
        return { state, commands: [] };
      }
      if (event.locationHash !== event.hash) {
        return settleLocation(state, event.locationHash);
      }
      if (event.historyEntry === event.entry) {
        return {
          state: { status: "closing", hash: event.hash, queued: null },
          commands: [{ type: "back" }],
        };
      }
      // Deep link o entrada ajena: se canoniza en el lugar, sin tocar el índice.
      return {
        state: IDLE,
        commands: [{ type: "replace", hash: panelStopHash(event.hash) }],
      };
    }

    case "location":
      return settleLocation(state, event.locationHash);

    case "watchdog": {
      if (state.status !== "closing") return { state, commands: [] };
      if (event.locationHash !== state.hash) {
        return settleLocation(state, event.locationHash);
      }
      const commands: PanelCommand[] = [{ type: "replace", hash: panelStopHash(state.hash) }];
      if (state.queued) {
        commands.push({ type: "push", hash: state.queued });
        return { state: { status: "open", hash: state.queued }, commands };
      }
      return { state: IDLE, commands };
    }
  }
}
