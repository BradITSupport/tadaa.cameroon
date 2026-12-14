"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { PROS } from "@/lib/data";

function InscriptionForm() {
  const router = useRouter();
  const params = useSearchParams();
  const [role, setRole] = useState<"user" | "pro">(params.get("role") === "pro" ? "pro" : "user");
  const [proId, setProId] = useState(PROS[0].id);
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
        body: JSON.stringify({ name, email, password, role, proId: role === "pro" ? proId : undefined }),
      });
      const data = await res.json();
      if (!res.ok) { setError(data.error ?? "Erreur lors de l'inscription."); return; }
      router.push(role === "pro" ? "/pro" : "/compte");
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
        <div className="auth-tabs" role="tablist" style={{ marginTop: 20 }}>
          <button type="button" role="tab" aria-selected={role === "user"} className={role === "user" ? "on" : ""} onClick={() => setRole("user")}>🏠 Membre</button>
          <button type="button" role="tab" aria-selected={role === "pro"} className={role === "pro" ? "on" : ""} onClick={() => setRole("pro")}>🛠️ Pro</button>
        </div>
        <form className="avis-form mini-card" onSubmit={submit}>
          <div className="field">
            <label htmlFor="reg-name">{role === "pro" ? "Nom du pro / artisan" : "Nom complet"}</label>
            <input id="reg-name" type="text" autoComplete="name" required minLength={2} maxLength={60} value={name} onChange={(e) => setName(e.target.value)} placeholder={role === "pro" ? "Serge M. · Plombier" : "Awa Mballa"} />
          </div>
          {role === "pro" && (
            <div className="field">
              <label htmlFor="reg-pro">Votre profil pro</label>
              <select id="reg-pro" value={proId} onChange={(e) => setProId(e.target.value)}>
                {PROS.map((p) => <option key={p.id} value={p.id}>{p.name} · {p.job}</option>)}
              </select>
            </div>
          )}
          <div className="field">
            <label htmlFor="reg-email">Email</label>
            <input id="reg-email" type="email" autoComplete="email" required maxLength={120} value={email} onChange={(e) => setEmail(e.target.value)} placeholder="awa@exemple.cm" />
          </div>
          <div className="field">
            <label htmlFor="reg-pass">Mot de passe</label>
            <input id="reg-pass" type="password" autoComplete="new-password" required minLength={8} maxLength={100} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="8 caractères minimum" />
          </div>
          {error && <p role="alert" style={{ color: "#B3382E", fontWeight: 700, fontSize: 14 }}>{error}</p>}
          <button className="btn btn-primary" type="submit" disabled={loading}>{loading ? "Création…" : role === "pro" ? "Créer mon espace pro" : "Créer mon compte"}</button>
          <p className="mc-sub" style={{ marginTop: 12 }}>Déjà membre ? <a href="/connexion" style={{ color: "var(--terra)", fontWeight: 800 }}>Se connecter →</a></p>
        </form>
      </div>
    </section>
  );
}

export default function InscriptionPage() {
  return (
    <Suspense>
      <InscriptionForm />
    </Suspense>
  );
}
