"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { PROS } from "@/lib/data";
import { dt } from "@/lib/i18n-data";
import { useLang } from "@/lib/i18n";
import { useCatalog } from "@/lib/useCatalog";
import SubNav from "@/components/SubNav";

function InscriptionForm() {
  const { t, lang } = useLang();
  useCatalog();
  const router = useRouter();
  const params = useSearchParams();
  const [role, setRole] = useState<"user" | "pro">(params.get("role") === "pro" ? "pro" : "user");
  const [proId, setProId] = useState(PROS[0]?.id ?? "");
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
      if (!res.ok) { setError(data.error ?? t("authpg.regErr")); return; }
      router.push(role === "pro" ? "/pro" : "/compte");
      router.refresh();
    } catch {
      setError(t("authpg.netErr"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <SubNav current="/inscription" />
    <section className="page-hero">
      <div className="wrap" style={{ maxWidth: 460 }}>
        <a href="/" className="btn btn-ghost btn-sm" style={{ marginBottom: 20 }}>{t("page.back")}</a>
        <h1>{t("authpg.regTitle")}</h1>
        <p>{t("authpg.regSub")}</p>
        <div className="auth-tabs" role="tablist" style={{ marginTop: 20 }}>
          <button type="button" role="tab" aria-selected={role === "user"} className={role === "user" ? "on" : ""} onClick={() => setRole("user")}>{t("authpg.member")}</button>
          <button type="button" role="tab" aria-selected={role === "pro"} className={role === "pro" ? "on" : ""} onClick={() => setRole("pro")}>{t("authpg.pro")}</button>
        </div>
        <form className="avis-form mini-card" onSubmit={submit}>
          <div className="field">
            <label htmlFor="reg-name">{role === "pro" ? t("authpg.proName") : t("authpg.fullName")}</label>
            <input id="reg-name" type="text" autoComplete="name" required minLength={2} maxLength={60} value={name} onChange={(e) => setName(e.target.value)} placeholder={role === "pro" ? "Serge M. · Plombier" : "Awa Mballa"} />
          </div>
          {role === "pro" && (
            <div className="field">
              <label htmlFor="reg-pro">{t("authpg.proProfile")}</label>
              <select id="reg-pro" value={proId} onChange={(e) => setProId(e.target.value)}>
                {PROS.map((p) => <option key={p.id} value={p.id}>{p.name} · {dt(p.job, lang)}</option>)}
              </select>
            </div>
          )}
          <div className="field">
            <label htmlFor="reg-email">Email</label>
            <input id="reg-email" type="email" autoComplete="email" required maxLength={120} value={email} onChange={(e) => setEmail(e.target.value)} placeholder="awa@exemple.cm" />
          </div>
          <div className="field">
            <label htmlFor="reg-pass">{t("authpg.password")}</label>
            <input id="reg-pass" type="password" autoComplete="new-password" required minLength={8} maxLength={100} value={password} onChange={(e) => setPassword(e.target.value)} placeholder={t("authpg.passPh")} />
          </div>
          {error && <p role="alert" style={{ color: "var(--red)", fontWeight: 700, fontSize: 14 }}>{error}</p>}
          <button className="btn btn-primary" type="submit" disabled={loading}>{loading ? t("authpg.creating") : role === "pro" ? t("authpg.createPro") : t("authpg.createAccount")}</button>
          <p className="mc-sub" style={{ marginTop: 12 }}>{t("authpg.haveAccount")} <a href="/connexion" style={{ color: "var(--terra)", fontWeight: 800 }}>{t("authpg.loginBtn")}</a></p>
        </form>
      </div>
    </section>
    </>
  );
}

export default function InscriptionPage() {
  return (
    <Suspense>
      <InscriptionForm />
    </Suspense>
  );
}
