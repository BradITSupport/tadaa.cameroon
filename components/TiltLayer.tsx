"use client";

import { useEffect } from "react";

/**
 * Tilt 3D niveau 1 — souris/trackpad uniquement (pointer: fine).
 * Sur tactile on privilégie le scroll natif : pas de conflit geste.
 * Désactivé si prefers-reduced-motion ou navigator.connection.saveData.
 * Le reflet spéculaire (.tilt-glare) est injecté une fois par carte.
 */
const SELECTOR =
  ".card:not(.herocard):not(.guar-strip), .pro-card, .rest-card, .mini-card, .review-card, .feat-artisan, .baro-card, .cat-tile, .pillar-card, .sb-card";
const MAX_DEG = 5;

export default function TiltLayer() {
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if ((navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData) return;
    if (!window.matchMedia("(pointer: fine)").matches) return;

    let active: HTMLElement | null = null;
    const heroOrb = document.querySelector<HTMLElement>(".hero-3d-orb");

    const ensureGlare = (el: HTMLElement) => {
      if (el.querySelector(":scope > .tilt-glare")) return;
      const g = document.createElement("span");
      g.className = "tilt-glare";
      g.setAttribute("aria-hidden", "true");
      el.appendChild(g);
    };

    const reset = () => {
      if (!active) return;
      active.classList.remove("is-tilting");
      active.style.transform = "";
      active.style.setProperty("--gx", "50%");
      active.style.setProperty("--gy", "50%");
      active = null;
    };

    const onOver = (e: PointerEvent) => {
      const el = (e.target as HTMLElement).closest?.(SELECTOR) as HTMLElement | null;
      if (el === active) return;
      reset();
      if (!el) return;
      ensureGlare(el);
      active = el;
      active.classList.add("is-tilting");
    };

    const onMove = (e: PointerEvent) => {
      if (heroOrb && (e.target as HTMLElement).closest?.(".herocard")) {
        const card = (e.target as HTMLElement).closest(".herocard") as HTMLElement;
        const hr = card.getBoundingClientRect();
        const hx = (e.clientX - hr.left) / hr.width - 0.5;
        const hy = (e.clientY - hr.top) / hr.height - 0.5;
        heroOrb.style.transform = `rotateX(${(-hy * 14).toFixed(2)}deg) rotateY(${(hx * 16).toFixed(2)}deg)`;
      } else if (heroOrb && heroOrb.style.transform) {
        heroOrb.style.transform = "";
      }
      if (!active) return;
      const r = active.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width - 0.5;
      const py = (e.clientY - r.top) / r.height - 0.5;
      const ry = px * MAX_DEG * 2;
      const rx = -py * MAX_DEG * 2;
      active.style.transform = `perspective(900px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) translateY(-1px)`;
      active.style.setProperty("--gx", `${((px + 0.5) * 100).toFixed(1)}%`);
      active.style.setProperty("--gy", `${((py + 0.5) * 100).toFixed(1)}%`);
    };

    const onScrollOrLeave = () => {
      reset();
      if (heroOrb) heroOrb.style.transform = "";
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
