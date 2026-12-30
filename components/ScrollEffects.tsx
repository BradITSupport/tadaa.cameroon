"use client";

import { useEffect, useState } from "react";

/**
 * Bouton discret "Retour en haut" avec anneau de progression fin en laiton/terracotta.
 */
export default function ScrollEffects() {
  const [progress, setProgress] = useState(0);
  const [showTop, setShowTop] = useState(false);

  useEffect(() => {
    let raf = 0;
    const update = () => {
      const scrollTop = window.scrollY || document.documentElement.scrollTop;
      const docHeight =
        document.documentElement.scrollHeight -
        document.documentElement.clientHeight;
      const pct = docHeight > 0 ? Math.min(100, Math.max(0, (scrollTop / docHeight) * 100)) : 0;
      setProgress(pct);
      setShowTop(scrollTop > 520);
      raf = 0;
    };

    const onScroll = () => {
      if (!raf) raf = window.requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (raf) window.cancelAnimationFrame(raf);
    };
  }, []);

  const scrollToTop = () => {
    window.scrollTo({
      top: 0,
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
    });
  };

  return (
    <>
      <div className="page-progress" aria-hidden="true">
        <span style={{ transform: `scaleX(${progress / 100})` }} />
      </div>
      <button
        type="button"
        className={`back-to-top${showTop ? " on" : ""}`}
        onClick={scrollToTop}
        aria-label="Remonter en haut de la page"
        title="Remonter en haut"
      >
        <svg viewBox="0 0 36 36" className="btt-ring" aria-hidden="true">
          <circle
            cx="18"
            cy="18"
            r="16"
            fill="none"
            stroke="currentColor"
            strokeOpacity="0.12"
            strokeWidth="1.5"
          />
          <circle
            cx="18"
            cy="18"
            r="16"
            fill="none"
            stroke="var(--terra)"
            strokeWidth="1.75"
            strokeDasharray="100.5"
            strokeDashoffset={100.5 - (100.5 * progress) / 100}
            strokeLinecap="round"
          />
        </svg>
        <span className="btt-arrow" aria-hidden="true">↑</span>
      </button>
    </>
  );
}
