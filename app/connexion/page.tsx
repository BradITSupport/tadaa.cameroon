"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function ConnexionPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) { setError(data.error ?? "Erreur de connexion."); return; }
      const role = data?.user?.role;
      router.push(role === "pro" ? "/pro" : role === "admin" ? "/admin" : "/compte");
      router.refresh();
    } catch {
      setError("Problème réseau. Réessayez.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="page-hero">
      <div className="wrap" style={{ maxWidth: 460 }}>
        <a href="/" className="btn btn-ghost btn-sm" style={{ marginBottom: 20 }}>← Retour à Tadaa</a>
        <h1>Bon <em>retour</em></h1>
        <p>Retrouvez vos missions, réservations et favoris.</p>
        <form className="avis-form mini-card" onSubmit={submit} style={{ marginTop: 24 }}>
          <div className="field">
            <label htmlFor="login-email">Email</label>
            <input id="login-email" type="email" autoComplete="email" required maxLength={120} value={email} onChange={(e) => setEmail(e.target.value)} placeholder="awa@exemple.cm" />
          </div>
          <div className="field">
            <label htmlFor="login-pass">Mot de passe</label>
            <input id="login-pass" type="password" autoComplete="current-password" required maxLength={100} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" />
          </div>
          {error && <p role="alert" style={{ color: "#B3382E", fontWeight: 700, fontSize: 14 }}>{error}</p>}
          <button className="btn btn-primary" type="submit" disabled={loading}>{loading ? "Connexion…" : "Se connecter"}</button>
          <p className="mc-sub" style={{ marginTop: 12 }}>Pas encore de compte ? <a href="/inscription" style={{ color: "var(--terra)", fontWeight: 800 }}>Créer un compte →</a></p>
        </form>
      </div>
    </section>
  );
}
