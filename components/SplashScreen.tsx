"use client";

import { useEffect, useState } from "react";

/**
 * Écran d'ouverture Tadaa : ivoire éditorial, sceau vert animé,
 * wordmark lettre par lettre, barre de progression et sortie fluide.
 */
export default function SplashScreen() {
  const [phase, setPhase] = useState<"init" | "show" | "exit" | "done">("init");

  useEffect(() => {
    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

    if (reduced) {
      const t = setTimeout(() => setPhase("done"), 0);
      return () => clearTimeout(t);
    }

    try {
      if (window.sessionStorage.getItem("tadaa-splash-seen") === "1") {
        const t = setTimeout(() => setPhase("done"), 0);
        return () => clearTimeout(t);
      }
      window.sessionStorage.setItem("tadaa-splash-seen", "1");
    } catch {
      // Ignore storage errors
    }

    const showTimer = setTimeout(() => setPhase("show"), 0);
    const exitTimer = setTimeout(() => setPhase("exit"), 1500);
    const doneTimer = setTimeout(() => setPhase("done"), 2100);

    return () => {
      clearTimeout(showTimer);
      clearTimeout(exitTimer);
      clearTimeout(doneTimer);
    };
  }, []);

  const skip = () => {
    if (phase === "done" || phase === "exit") return;
    setPhase("exit");
    setTimeout(() => setPhase("done"), 550);
  };

  if (phase === "done" || phase === "init") return null;

  return (
    <div
      className={`tadaa-splash${phase === "exit" ? " is-exit" : ""}`}
      role="status"
      aria-label="Chargement de Tadaa Cameroun"
      onClick={skip}
    >
      <div className="splash-grain" aria-hidden="true" />
      <span className="splash-dot d1" aria-hidden="true" />
      <span className="splash-dot d2" aria-hidden="true" />
      <span className="splash-dot d3" aria-hidden="true" />

      <div className="splash-center">
        <div className="splash-crest" aria-hidden="true">
          <svg viewBox="0 0 120 120" className="splash-ring-svg">
            <circle cx="60" cy="60" r="54" fill="none" stroke="rgba(15,92,76,0.15)" strokeWidth="1" />
            <circle cx="60" cy="60" r="54" fill="none" stroke="#0F5C4C" strokeWidth="1.5" strokeLinecap="round" className="splash-ring-draw" />
            <circle cx="60" cy="6" r="4" fill="#C85A2B" className="splash-ring-dot" />
          </svg>
          <div className="splash-seal">
            <span>T</span>
          </div>
        </div>

        <div className="splash-title-wrap">
          <div className="splash-wordmark" aria-label="Tadaa">
            {"Tadaa".split("").map((c, i) => (
              <span key={i} className="splash-letter" style={{ animationDelay: `${180 + i * 70}ms` }}>{c}</span>
            ))}
            <span className="splash-letter dot" style={{ animationDelay: "520ms" }}>.</span>
          </div>
        </div>
        <div className="splash-sub-wrap">
          <p className="splash-sub">Douala · Le bon pro, chez vous</p>
        </div>

        <div className="splash-progress" aria-hidden="true">
          <i />
        </div>
      </div>

      <button
        type="button"
        className="splash-skip"
        onClick={(e) => {
          e.stopPropagation();
          skip();
        }}
      >
        Entrer →
      </button>
    </div>
  );
}
