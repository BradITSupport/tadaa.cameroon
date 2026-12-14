"use client";

import { useCallback, useEffect, useRef, useState } from "react";

type Msg = {
  id: number; senderId: string; senderName: string; body: string;
  createdAt: string; mine: boolean;
};

type Props = {
  missionId: string;
  missionCode?: string;
  peerName: string;
  onClose: () => void;
};

function fmtTime(iso: string) {
  return new Date(iso).toLocaleString("fr-FR", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
}

export default function MessagesPanel({ missionId, missionCode, peerName, onClose }: Props) {
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [draft, setDraft] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [closed, setClosed] = useState(false);
  const [error, setError] = useState("");
  const bottomRef = useRef<HTMLDivElement>(null);

  const load = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const res = await fetch(`/api/messages?mission=${encodeURIComponent(missionId)}`);
      if (res.status === 409) { setClosed(true); return; }
      if (!res.ok) { setError("Impossible de charger la conversation."); return; }
      const j = await res.json();
      setMsgs(j.messages);
      setError("");
    } finally {
      setLoading(false);
    }
  }, [missionId]);

  useEffect(() => { load(); }, [load]);

  // Polling léger : voir arriver les réponses sans recharger.
  // En pause quand l'onglet est caché (perf + batterie).
  useEffect(() => {
    let t: ReturnType<typeof setInterval> | null = null;
    const start = () => { if (!t) t = setInterval(() => load(true), 12000); };
    const stop = () => { if (t) { clearInterval(t); t = null; } };
    const onVis = () => (document.hidden ? stop() : (load(true), start()));
    if (!document.hidden) start();
    document.addEventListener("visibilitychange", onVis);
    return () => { stop(); document.removeEventListener("visibilitychange", onVis); };
  }, [load]);

  // Échap ferme le panneau
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: "smooth" }); }, [msgs.length]);

  const send = async () => {
    const text = draft.trim();
    if (!text || sending) return;
    setSending(true);
    try {
      const res = await fetch("/api/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mission_id: missionId, body: text }),
      });
      if (res.ok) { setDraft(""); await load(true); }
      else {
        const j = await res.json().catch(() => ({}));
        setError(j.error ?? "Envoi impossible.");
      }
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="msg-panel" role="dialog" aria-label={`Conversation avec ${peerName}`}>
      <div className="msg-head">
        <div>
          <b>💬 {peerName}</b>
          {missionCode && <div className="mc-sub">Mission {missionCode}</div>}
        </div>
        <button className="icon-btn" onClick={onClose} aria-label="Fermer">✕</button>
      </div>

      <div className="msg-list">
        {loading && <p className="mc-sub" style={{ textAlign: "center", padding: 20 }}>Chargement…</p>}
        {!loading && msgs.length === 0 && !closed && (
          <p className="mc-sub" style={{ textAlign: "center", padding: 20 }}>
            Aucun message. Dites bonjour à {peerName} 👋
          </p>
        )}
        {closed && (
          <p className="mc-sub" style={{ textAlign: "center", padding: 20 }}>
            Mission clôturée : la messagerie est fermée.
          </p>
        )}
        {msgs.map((m) => (
          <div key={m.id} className={`msg-bubble${m.mine ? " mine" : ""}`}>
            {!m.mine && <div className="msg-sender">{m.senderName}</div>}
            <div className="msg-body">{m.body}</div>
            <div className="msg-time">{fmtTime(m.createdAt)}</div>
          </div>
        ))}
        <div ref={bottomRef} />
      </div>

      {error && <p className="mc-sub" style={{ color: "var(--terra)", padding: "0 14px" }}>{error}</p>}

      {!closed && (
        <form
          className="msg-form"
          onSubmit={(e) => { e.preventDefault(); send(); }}
        >
          <input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder={`Écrire à ${peerName}…`}
            maxLength={1000}
            aria-label="Votre message"
          />
          <button className="btn btn-primary btn-sm" type="submit" disabled={sending || !draft.trim()}>
            {sending ? "…" : "➤"}
          </button>
        </form>
      )}
    </div>
  );
}
