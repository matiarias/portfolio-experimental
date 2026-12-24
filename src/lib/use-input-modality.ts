"use client";

import { useEffect } from "react";
import { modalityFor } from "./input-modality";

/**
 * Registra la modalidad de entrada en `<html data-input-modality>`.
 *
 * El foco real no se toca: sigue en el botón o enlace que corresponda. El CSS
 * usa el atributo para no pintar el anillo de foco después de un toque o clic,
 * mientras el teclado conserva el anillo visible. El efecto corre después de
 * hidratar, así que el primer render del cliente sigue coincidiendo con el HTML.
 */
export function useInputModality() {
  useEffect(() => {
    const root = document.documentElement;

    const apply = (modality: ReturnType<typeof modalityFor>) => {
      if (!modality || root.dataset.inputModality === modality) return;
      root.dataset.inputModality = modality;
    };

    const onPointerDown = (event: PointerEvent) => {
      apply(modalityFor({ kind: "pointer", pointerType: event.pointerType }));
    };
    const onTouchStart = () => {
      apply(modalityFor({ kind: "touch" }));
    };
    const onKeyDown = (event: KeyboardEvent) => {
      apply(modalityFor({ kind: "key", key: event.key }));
    };

    document.addEventListener("pointerdown", onPointerDown, { capture: true, passive: true });
    document.addEventListener("touchstart", onTouchStart, { capture: true, passive: true });
    document.addEventListener("keydown", onKeyDown, true);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown, true);
      document.removeEventListener("touchstart", onTouchStart, true);
      document.removeEventListener("keydown", onKeyDown, true);
      delete root.dataset.inputModality;
    };
  }, []);
}
