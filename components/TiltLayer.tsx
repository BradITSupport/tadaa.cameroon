"use client";

import { useEffect } from "react";

/**
 * Relief léger — souris/trackpad uniquement (pointer: fine).
 * Sur tactile on privilégie le scroll natif : pas de conflit geste.
 * Désactivé si prefers-reduced-motion ou navigator.connection.saveData.
 */
const SELECTOR =
  ".card:not(.herocard):not(.guar-strip), .pro-card, .rest-card, .event-card, .feat-artisan, .cat-tile, .pillar-card, .sb-card";
const MAX_DEG = 1.5;

export default function TiltLayer() {
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if ((navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData) return;
    if (!window.matchMedia("(pointer: fine)").matches) return;

    let active: HTMLElement | null = null;
    const heroBoard = document.querySelector<HTMLElement>(".hero-local-board");

    const reset = () => {
      if (!active) return;
      active.classList.remove("is-tilting");
      active.style.transform = "";
      active.style.removeProperty("--tilt-x");
      active.style.removeProperty("--tilt-y");
      active = null;
    };

    const onOver = (e: PointerEvent) => {
      const el = (e.target as HTMLElement).closest?.(SELECTOR) as HTMLElement | null;
      if (el === active) return;
      reset();
      if (!el) return;
      active = el;
      active.classList.add("is-tilting");
    };

    const onMove = (e: PointerEvent) => {
      if (heroBoard && (e.target as HTMLElement).closest?.(".herocard")) {
        const card = (e.target as HTMLElement).closest(".herocard") as HTMLElement;
        const hr = card.getBoundingClientRect();
        const hx = (e.clientX - hr.left) / hr.width - 0.5;
        const hy = (e.clientY - hr.top) / hr.height - 0.5;
        heroBoard.style.transform = `rotateX(${(-hy * 3).toFixed(2)}deg) rotateY(${(hx * 4).toFixed(2)}deg)`;
      } else if (heroBoard && heroBoard.style.transform) {
        heroBoard.style.transform = "";
      }
      if (!active) return;
      const r = active.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width - 0.5;
      const py = (e.clientY - r.top) / r.height - 0.5;
      const ry = px * MAX_DEG;
      const rx = -py * MAX_DEG;
      active.style.setProperty("--tilt-x", `${rx.toFixed(2)}deg`);
      active.style.setProperty("--tilt-y", `${ry.toFixed(2)}deg`);
    };

    const onScrollOrLeave = () => {
      reset();
      if (heroBoard) heroBoard.style.transform = "";
    };

    document.addEventListener("pointerover", onOver, { passive: true });
    document.addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("pointerleave", onScrollOrLeave);
    window.addEventListener("scroll", onScrollOrLeave, { passive: true });
    return () => {
      document.removeEventListener("pointerover", onOver);
      document.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerleave", onScrollOrLeave);
      window.removeEventListener("scroll", onScrollOrLeave);
      reset();
    };
  }, []);

  return null;
}
