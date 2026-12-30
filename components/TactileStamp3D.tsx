"use client";

import { useState, useSyncExternalStore } from "react";
import { Icon } from "./Icon";

type NavigatorWithConnection = Navigator & {
  connection?: EventTarget & { saveData?: boolean };
};

function subscribeStaticMode(onChange: () => void) {
  const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const connection = (navigator as NavigatorWithConnection).connection;
  motion.addEventListener("change", onChange);
  connection?.addEventListener("change", onChange);
  return () => {
    motion.removeEventListener("change", onChange);
    connection?.removeEventListener("change", onChange);
  };
}

function getStaticMode() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
    !!(navigator as NavigatorWithConnection).connection?.saveData;
}

/**
 * Sceau 3D niveau 2 — carte interactive preserve-3d (recto/verso au tap).
 * Fallback : prefers-reduced-motion ou saveData => rendu statique recto.
 */
export default function TactileStamp3D({
  frontLabel,
  backTitle,
  backSub,
  ariaLabel,
}: {
  frontLabel: string;
  backTitle: string;
  backSub: string;
  ariaLabel: string;
}) {
  const [flipped, setFlipped] = useState(false);
  const staticMode = useSyncExternalStore(subscribeStaticMode, getStaticMode, () => false);

  if (staticMode) {
    return (
      <span className="stamp3d" aria-hidden="true">
        <span className="stamp3d-in" style={{ transform: "none" }}>
          <span className="stamp3d-face stamp3d-front">
            <Icon name="shield" size={30} sw={1.5} />
            <b style={{ fontSize: 15 }}>{frontLabel}</b>
          </span>
        </span>
      </span>
    );
  }

  return (
    <button
      type="button"
      className={`stamp3d${flipped ? " flipped" : ""}`}
      onClick={() => setFlipped((f) => !f)}
      aria-label={ariaLabel}
      aria-pressed={flipped}
    >
      <span className="stamp3d-in">
        <span className="stamp3d-face stamp3d-front">
          <Icon name="shield" size={30} sw={1.5} />
          <b style={{ fontSize: 15 }}>{frontLabel}</b>
        </span>
        <span className="stamp3d-face stamp3d-back">
          <Icon name="badgeCheck" size={26} sw={1.5} />
          <b style={{ fontSize: 14 }}>{backTitle}</b>
          <small>{backSub}</small>
        </span>
      </span>
      <span className="stamp3d-hint" aria-hidden="true"><Icon name="rotate" size={11} sw={2.5} /></span>
    </button>
  );
}
