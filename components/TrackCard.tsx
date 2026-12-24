"use client";

import { useEffect, useRef, useState } from "react";
import { useLang } from "@/lib/i18n";
import { Icon } from "@/components/Icon";

// Suivi technicien : ETA persisté en localStorage (deadline absolue),
// compte à rebours + notification une seule fois à l'arrivée
export default function TrackCard({ missionId, proName, onArrived }: { missionId: string; proName: string; onArrived: () => void }) {
  const { t } = useLang();
  const [state, setState] = useState<{ endAt: number; totalSec: number; left: number; arrived: boolean } | null>(null);
  const notified = useRef(false);

  useEffect(() => {
    const key = `tadaa-track-${missionId}`;
    const hash = [...missionId].reduce((a, c) => a + c.charCodeAt(0), 0);
    const totalSec = 180 + (hash % 420); // 3 à 10 min, stable par mission
    let endAt = 0;
    try {
      const raw = window.localStorage.getItem(key);
      const saved = raw ? JSON.parse(raw) as { endAt?: number } : null;
      endAt = typeof saved?.endAt === "number" ? saved.endAt : 0;
    } catch {}
    if (!endAt) {
      endAt = Date.now() + totalSec * 1000;
      try { window.localStorage.setItem(key, JSON.stringify({ endAt })); } catch {}
    }
    const left = Math.max(0, Math.ceil((endAt - Date.now()) / 1000));
    const wasArrived = left === 0;
    notified.current = wasArrived; // déjà arrivé avant ce montage : pas de re-notif
    setState({ endAt, totalSec, left, arrived: wasArrived });
    if (!wasArrived) {
      const iv = setInterval(() => {
        setState((prev) => {
          if (!prev) return prev;
          const l = Math.max(0, Math.ceil((prev.endAt - Date.now()) / 1000));
          return { ...prev, left: l, arrived: l === 0 };
        });
      }, 1000);
      return () => clearInterval(iv);
    }
  }, [missionId]);

  const left = state?.left ?? 0;
  const totalSec = state?.totalSec ?? 1;
  const arrived = state?.arrived ?? false;

  useEffect(() => {
    if (arrived && !notified.current) {
      notified.current = true;
      onArrived();
    }
  }, [arrived, onArrived]);

  const mm = String(Math.floor(left / 60)).padStart(1, "0");
  const ss = String(left % 60).padStart(2, "0");
  const pct = Math.min(100, Math.round(((totalSec - left) / totalSec) * 100));

  return (
    <div className={`track-card${arrived ? " track-arrived" : ""}`}>
      <div className="track-top">
        <span className="track-dot" />
        <div>
          <div className="track-title">{arrived ? t("track.arrivedBadge") : `${t("track.title")} · ${proName}`}</div>
          <div className="track-sub">{arrived ? t("track.arrived", { name: proName }) : t("track.onTheWay")}</div>
        </div>
      </div>
      <div className="track-eta">
        <Icon name={arrived ? "check" : "truck"} size={20} />
        <b>{arrived ? "0:00" : `${mm}:${ss}`}</b>
        <span className="track-sub">{t("track.eta")}</span>
      </div>
      <div className="track-bar"><i style={{ width: `${pct}%` }} /></div>
    </div>
  );
}
