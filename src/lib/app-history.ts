/**
 * Estado que entiende el App Router de Next. Si falta `__NA`, su listener de
 * `popstate` recarga la página al volver a una entrada creada por la app.
 */
const NEXT_HISTORY_FLAG = "__NA";
const NEXT_HISTORY_TREE = "__PRIVATE_NEXTJS_INTERNALS_TREE";

export function historyStateWithNext(
  current: unknown,
  custom: Record<string, unknown> | null,
): Record<string, unknown> {
  const previous = current && typeof current === "object" ? (current as Record<string, unknown>) : null;
  const data: Record<string, unknown> = { ...(custom ?? {}), [NEXT_HISTORY_FLAG]: true };
  if (previous?.[NEXT_HISTORY_TREE] !== undefined) {
    data[NEXT_HISTORY_TREE] = previous[NEXT_HISTORY_TREE];
  }
  return data;
}

function writeHistory(method: "pushState" | "replaceState", hash: string, custom: Record<string, unknown> | null) {
  if (typeof window === "undefined") return;
  const data = historyStateWithNext(window.history.state, custom);
  // Next parchea `history.pushState`/`replaceState` para encolar un restore
  // asíncrono del router. En un cambio de hash ese restore posterior puede
  // pisar la URL de un cierre o una reapertura ya iniciados. Llamar al método
  // nativo conserva el estado interno sin abrir esa carrera.
  History.prototype[method].call(window.history, data, "", hash);
}

export function pushHistoryState(hash: string, custom: Record<string, unknown> | null = null) {
  writeHistory("pushState", hash, custom);
}

export function replaceHistoryState(hash: string, custom: Record<string, unknown> | null = null) {
  writeHistory("replaceState", hash, custom);
}
