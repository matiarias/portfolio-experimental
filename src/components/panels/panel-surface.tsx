"use client";

import { useEffect, useId, useLayoutEffect, useRef, type ReactNode, type RefObject } from "react";
import { useGSAP } from "@gsap/react";
import { gsap } from "gsap";
import type { PanelHash } from "@/lib/alley-location";

export type PanelOrigin = { hash: PanelHash; trigger: HTMLElement };

export default function PanelSurface({
  hash,
  title,
  tone,
  close,
  languageLinks,
  originRef,
  onClose,
  children,
}: {
  hash: PanelHash;
  title: string;
  tone: "about" | "experience" | "contact";
  close: string;
  languageLinks: ReactNode;
  originRef: RefObject<PanelOrigin | null>;
  onClose: () => void;
  children: ReactNode;
}) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const surfaceRef = useRef<HTMLElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const titleId = useId();

  useLayoutEffect(() => {
    const body = bodyRef.current;
    const target = Array.from(body?.querySelectorAll<HTMLElement>("[data-panel-anchor]") ?? []).find(
      (item) => item.dataset.panelAnchor === hash.slice(1),
    );
    if (body) {
      body.scrollTop = target ? target.getBoundingClientRect().top - body.getBoundingClientRect().top - 12 : 0;
    }
    (target ?? closeRef.current)?.focus({ preventScroll: true });
  }, [hash]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
        return;
      }
      if (event.key !== "Tab") return;
      const dialog = dialogRef.current;
      if (!dialog) return;
      const items = dialog.querySelectorAll<HTMLElement>('a[href], button, [tabindex]:not([tabindex="-1"])');
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (!dialog.contains(document.activeElement)) {
        event.preventDefault();
        first.focus();
      } else if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  useGSAP(
    () => {
      const surface = surfaceRef.current;
      if (!surface || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      const origin = originRef.current;
      let from: gsap.TweenVars = { scale: 0.965 };
      if (origin?.hash === hash && origin.trigger.isConnected) {
        const trigger = origin.trigger.getBoundingClientRect();
        const panel = surface.getBoundingClientRect();
        if (trigger.width && trigger.height && panel.width && panel.height) {
          from = {
            x: trigger.left - panel.left,
            y: trigger.top - panel.top,
            scaleX: trigger.width / panel.width,
            scaleY: trigger.height / panel.height,
          };
        }
      }
      const tween = gsap.from(surface, {
        ...from,
        opacity: 0,
        duration: 0.34,
        ease: "power2.out",
        clearProps: "transform,opacity",
      });
      const settle = window.setTimeout(() => {
        if (tween.isActive()) tween.progress(1);
      }, 400);
      tween.eventCallback("onComplete", () => window.clearTimeout(settle));
      return () => window.clearTimeout(settle);
    },
    { scope: surfaceRef },
  );

  return (
    <div
      className="chapter-dialog"
      data-tone={tone}
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
    >
      <article className="chapter-surface" ref={surfaceRef}>
        <header className="chapter-toolbar">
          {languageLinks}
          <button type="button" className="chapter-close" ref={closeRef} onClick={onClose}>
            {close}
          </button>
        </header>
        <div className="chapter-body" ref={bodyRef} role="region" aria-labelledby={titleId} tabIndex={0}>
          <h1 className="chapter-title" id={titleId}>
            {title}
          </h1>
          {children}
        </div>
      </article>
    </div>
  );
}
