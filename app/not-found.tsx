"use client";

import { useLang } from "@/lib/i18n";

export default function NotFound() {
  const { t } = useLang();
  return (
    <section className="page-hero">
      <div className="wrap" style={{ maxWidth: 520, textAlign: "center" }}>
        <div style={{ fontSize: 72 }}>🧭</div>
        <h1>{t("nf.title")}</h1>
        <p>{t("nf.sub")}</p>
        <a href="/" className="btn btn-primary" style={{ marginTop: 16, display: "inline-block" }}>{t("nf.back")}</a>
      </div>
    </section>
  );
}
