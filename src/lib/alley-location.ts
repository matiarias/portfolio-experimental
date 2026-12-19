import type { Dictionary } from "@/content/portfolio";
import { stops, type StopId } from "@/content/scene";

export type PanelHash = "#about/details" | "#contact/details" | `#experience/${string}`;

export function stopFromHash(hash: string): StopId | null {
  if (hash.startsWith("#experience/")) return "experience";
  if (hash === "#about/details") return "about";
  if (hash === "#contact/details") return "contact";
  return stops.find((stop) => stop.hash === hash)?.id ?? null;
}

export function projectHash(id: string): `#experience/${string}` {
  return `#experience/${id}`;
}

export function panelFromLocation(hash: string, experience: Dictionary["experience"]): PanelHash | null {
  if (hash === "#about/details" || hash === "#contact/details" || hash === "#experience/details") return hash;
  const prefix = "#experience/";
  if (!hash.startsWith(prefix)) return null;
  // Use the localized content already supplied by the server. Only canonical IDs are valid.
  const id = hash.slice(prefix.length);
  const match = /^(0|[1-9]\d*)-(0|[1-9]\d*)$/.exec(id);
  if (!match) return null;
  return experience[Number(match[1])]?.highlights[Number(match[2])] ? projectHash(id) : null;
}
