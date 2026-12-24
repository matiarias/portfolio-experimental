export type InputModality = "pointer" | "keyboard";

const MODIFIER_KEYS = new Set([
  "Alt",
  "AltGraph",
  "CapsLock",
  "Control",
  "Fn",
  "Meta",
  "NumLock",
  "ScrollLock",
  "Shift",
  "Symbol",
  "SymbolLock",
]);

export type ModalitySignal =
  { kind: "pointer"; pointerType?: string } | { kind: "touch" } | { kind: "key"; key: string };

/**
 * Traduce una entrada real del usuario a la modalidad que debe pintar el foco.
 * Las teclas modificadoras solas no cambian la modalidad: combinar un clic con
 * Shift o Meta no convierte la interacción en navegación por teclado.
 */
export function modalityFor(signal: ModalitySignal): InputModality | null {
  if (signal.kind === "key") {
    if (!signal.key || MODIFIER_KEYS.has(signal.key)) return null;
    return "keyboard";
  }
  return "pointer";
}
