"use client";

import { useEffect } from "react";

/**
 * Restaure la position de scroll après un rechargement complet
 * (retour d'un onglet Maps/WhatsApp, onglet évincé par le mobile…).
 * La position est sauvegardée par URL en sessionStorage ; le scroll
 * est restauré instantanément, sauf si l'URL porte un ancrage #.
 */
export default function ScrollRestore() {
  useEffect(() => {
    const storageKey = () =>
      "tadaa-scroll:" + window.location.pathname + window.location.search;

    let raf = 0;
    const save = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        try {
          sessionStorage.setItem(storageKey(), String(Math.round(window.scrollY)));
        } catch {}
      });
    };

    const restore = () => {
      if (window.location.hash) return; // l'ancrage # gagne
      try {
        const raw = sessionStorage.getItem(storageKey());
        const y = raw ? parseInt(raw, 10) : 0;
        if (y > 0) {
          window.scrollTo({ top: y, behavior: "instant" as ScrollBehavior });
        }
      } catch {}
    };

    // Restauration : au montage, puis une fois les images/ polices posées
    // si l'utilisateur n'a pas déjà scrollé entre-temps.
    const rafId = requestAnimationFrame(restore);
    const onLoad = () => {
      if (window.scrollY < 40) restore();
    };
    if (document.readyState === "complete") onLoad();
    else window.addEventListener("load", onLoad, { once: true });

    window.addEventListener("scroll", save, { passive: true });
    window.addEventListener("pagehide", save);
    window.addEventListener("beforeunload", save);
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "hidden") save();
    });

    return () => {
      cancelAnimationFrame(raf);
      cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", save);
      window.removeEventListener("pagehide", save);
      window.removeEventListener("beforeunload", save);
      window.removeEventListener("load", onLoad);
    };
  }, []);

  return null;
}
