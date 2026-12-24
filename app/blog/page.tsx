import type { Metadata } from "next";
import Link from "next/link";
import { getArticles } from "@/lib/catalog";
import SubNav from "@/components/SubNav";

export const instant = false;

export const metadata: Metadata = {
  title: "Le blog · Tadaa",
  description: "Conseils, recettes et bons plans du quartier.",
};

export default async function BlogPage() {
  const articles = getArticles();
  return (
    <>
      <SubNav current="/blog" />
      <section className="blog-hero">
        <div className="wrap">
          <a href="/" className="btn btn-ghost btn-sm" style={{ marginBottom: 20 }}>← Retour à Tadaa</a>
          <h1>Le blog <em>du quartier</em></h1>
          <p>Conseils, recettes et bons plans, écrits par ceux qui vivent ici.</p>
        </div>
      </section>
      <div className="wrap blog-grid">
        {articles.map((a) => (
          <Link key={a.slug} href={`/blog/${a.slug}`} className="blog-card" style={{ textDecoration: "none", color: "inherit", display: "block" }}>
            <div className="blog-img" style={{ background: a.bg }}>{a.emoji}</div>
            <div className="blog-body">
              <span className="blog-tag">{a.tag}</span>
              <h2>{a.title}</h2>
              <p>{a.excerpt}</p>
              <div className="blog-meta">{a.date} · {a.read} de lecture</div>
            </div>
          </Link>
        ))}
      </div>
    </>
  );
}
