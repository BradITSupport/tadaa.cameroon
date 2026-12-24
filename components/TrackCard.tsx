"use client";

import { useEffect, useRef, useState } from "react";
import { useLang } from "@/lib/i18n";
import { Icon } from "@/components/Icon";

// Suivi technicien : ETA déterministe par mission + compte à rebours + alerte arrivée
export default function TrackCard({ missionId, proName, onArrived }: { missionId: string; proName: string; onArrived: () => void }) {
  const { t } = useLang();
  const hash = [...missionId].reduce((a, c) => a + c.charCodeAt(0), 0);
  const totalSec = 180 + (hash % 420); // 3 à 10 min, stable par mission
  const [left, setLeft] = useState(totalSec);
  const [arrived, setArrived] = useState(false);
  const notified = useRef(false);

  useEffect(() => {
    const iv = setInterval(() => setLeft((v) => Math.max(0, v - 1)), 1000);
    return () => clearInterval(iv);
  }, []);

  useEffect(() => {
    if (left === 0 && !notified.current) {
      notified.current = true;
      setArrived(true);
      onArrived();
    }
  }, [left, onArrived]);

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
