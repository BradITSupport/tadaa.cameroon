"use client";

import { useState } from "react";
import { useLang } from "@/lib/i18n";
import { Icon } from "@/components/Icon";

export type AuthUser = { name: string; email: string; role?: string; pro_id?: string | null };

function trapTab(e: React.KeyboardEvent<HTMLElement>) {
  if (e.key !== "Tab") return;
  const root = e.currentTarget;
  const items = root.querySelectorAll<HTMLElement>(
    'a[href], button:not([disabled]), input:not([disabled]), select, textarea, [tabindex]:not([tabindex="-1"])'
  );
  if (!items.length) return;
  const first = items[0];
  const last = items[items.length - 1];
  if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
  else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
}

export default function AuthModal({ mode, setMode, onAuth, onClose }: {
  mode: "login" | "register";
  setMode: (m: "login" | "register") => void;
  onAuth: (u: AuthUser) => void;
  onClose: () => void;
}) {
  const { t } = useLang();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const endpoint = mode === "login" ? "/api/auth/login" : "/api/auth/register";
      const body: Record<string, string> = { email, password };
      if (mode === "register") body.name = name;
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) { setError(data.error ?? t("auth.errGeneric")); return; }
      onAuth(data.user);
    } catch {
      setError(t("auth.errNetwork"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-back on" onClick={onClose} onKeyDown={trapTab}>
      <div className="modal" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-label={mode === "login" ? t("auth.login") : t("auth.register")}>
        <button className="modal-close" autoFocus onClick={onClose} aria-label="Fermer"><Icon name="x" size={16} /></button>
        <div className="auth-tabs" role="tablist">
          <button role="tab" aria-selected={mode === "login"} className={mode === "login" ? "on" : ""} onClick={() => { setMode("login"); setError(""); }}>{t("auth.login")}</button>
          <button role="tab" aria-selected={mode === "register"} className={mode === "register" ? "on" : ""} onClick={() => { setMode("register"); setError(""); }}>{t("auth.register")}</button>
        </div>
        <h2>{mode === "login" ? t("auth.back") : t("auth.join")}</h2>
        <p className="sub">{mode === "login" ? t("auth.loginSub") : t("auth.registerSub")}</p>
        <form onSubmit={submit} style={{ marginTop: 16 }}>
          {mode === "register" && (
            <div className="field">
              <label htmlFor="auth-name">{t("auth.name")}</label>
              <input id="auth-name" type="text" autoComplete="name" required minLength={2} maxLength={60} value={name} onChange={(e) => setName(e.target.value)} placeholder={t("auth.namePh")} />
            </div>
          )}
          <div className="field">
            <label htmlFor="auth-email">{t("auth.email")}</label>
            <input id="auth-email" type="email" autoComplete="email" required maxLength={120} value={email} onChange={(e) => setEmail(e.target.value)} placeholder={t("auth.emailPh")} />
          </div>
          <div className="field">
            <label htmlFor="auth-pass">{t("auth.password")}</label>
            <input id="auth-pass" type="password" autoComplete={mode === "login" ? "current-password" : "new-password"} required minLength={mode === "register" ? 8 : 1} maxLength={100} value={password} onChange={(e) => setPassword(e.target.value)} placeholder={mode === "register" ? t("auth.passPhNew") : t("auth.passPhOld")} />
          </div>
          {error && <p role="alert" style={{ color: "var(--red)", fontWeight: 700, fontSize: 14, margin: "0 0 12px" }}>{error}</p>}
          <button className="btn btn-primary btn-lg" type="submit" disabled={loading} style={{ width: "100%" }}>
            {loading ? t("auth.moment") : mode === "login" ? t("auth.submitLogin") : t("auth.submitRegister")}
          </button>
        </form>
        {mode === "register" && (
          <p className="mc-sub" style={{ marginTop: 12 }}>{t("auth.proLink")} <a href="/inscription?role=pro" style={{ color: "var(--terra)", fontWeight: 800 }}>{t("auth.proLinkGo")}</a></p>
        )}
      </div>
    </div>
  );
}
