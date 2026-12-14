"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function InscriptionPage() {
  const router = useRouter();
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
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password }),
      });
      const data = await res.json();
      if (!res.ok) { setError(data.error ?? "Erreur lors de l'inscription."); return; }
      router.push("/compte");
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
        <h1>Créer votre <em>compte</em></h1>
        <p>Rejoignez le quartier : missions, réservations et avis au même endroit.</p>
        <form className="avis-form mini-card" onSubmit={submit} style={{ marginTop: 24 }}>
          <div className="field">
            <label htmlFor="reg-name">Nom complet</label>
            <input id="reg-name" type="text" autoComplete="name" required minLength={2} maxLength={60} value={name} onChange={(e) => setName(e.target.value)} placeholder="Awa Mballa" />
          </div>
          <div className="field">
            <label htmlFor="reg-email">Email</label>
            <input id="reg-email" type="email" autoComplete="email" required maxLength={120} value={email} onChange={(e) => setEmail(e.target.value)} placeholder="awa@exemple.cm" />
          </div>
          <div className="field">
            <label htmlFor="reg-pass">Mot de passe</label>
            <input id="reg-pass" type="password" autoComplete="new-password" required minLength={8} maxLength={100} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="8 caractères minimum" />
          </div>
          {error && <p role="alert" style={{ color: "#B3382E", fontWeight: 700, fontSize: 14 }}>{error}</p>}
          <button className="btn btn-primary" type="submit" disabled={loading}>{loading ? "Création…" : "Créer mon compte"}</button>
          <p className="mc-sub" style={{ marginTop: 12 }}>Déjà membre ? <a href="/connexion" style={{ color: "var(--terra)", fontWeight: 800 }}>Se connecter →</a></p>
        </form>
      </div>
    </section>
  );
}
