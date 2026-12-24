import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getArticles } from "@/lib/catalog";
import SubNav from "@/components/SubNav";

export const instant = false;

export async function generateStaticParams() {
  return getArticles().map((a) => ({ slug: a.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const articles = getArticles();
  const article = articles.find((a) => a.slug === slug);
  if (!article) return { title: "Article introuvable · Tadaa" };
  return {
    title: `${article.title} · Tadaa`,
    description: article.excerpt,
  };
}

export default async function ArticlePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const articles = getArticles();
  const article = articles.find((a) => a.slug === slug);
  if (!article) notFound();

  const others = articles.filter((a) => a.slug !== slug).slice(0, 2);

  return (
    <>
      <SubNav current="/blog" />
      <article className="page-hero">
        <div className="wrap" style={{ maxWidth: 720 }}>
          <Link href="/blog" className="btn btn-ghost btn-sm" style={{ marginBottom: 20 }}>← Tous les articles</Link>
          <span className="blog-tag">{article.tag}</span>
          <h1 style={{ marginTop: 12 }}>{article.title}</h1>
          <div className="blog-meta" style={{ marginTop: 8 }}>{article.date} · {article.read} de lecture</div>
        </div>
      </article>

      <div className="wrap" style={{ maxWidth: 720, paddingBottom: 80 }}>
        <div className="blog-img" style={{ background: article.bg, fontSize: 64, marginBottom: 32 }}>{article.emoji}</div>

        {article.intro.map((p, i) => <p key={i} style={{ fontSize: 18, lineHeight: 1.75, marginBottom: 20 }}>{p}</p>)}

        {article.sections.map((s) => (
          <section key={s.h2} style={{ marginTop: 36 }}>
            <h2 style={{ fontSize: 24 }}>{s.h2}</h2>
            {s.paragraphs.map((p, i) => <p key={i} style={{ fontSize: 17, lineHeight: 1.75, marginTop: 12 }}>{p}</p>)}
            {s.tips && (
              <ul style={{ marginTop: 16, paddingLeft: 22 }}>
                {s.tips.map((t) => <li key={t} style={{ fontSize: 16, lineHeight: 1.6, marginBottom: 6 }}>{t}</li>)}
              </ul>
            )}
          </section>
        ))}

        {article.outro.map((p, i) => <p key={i} style={{ fontSize: 18, lineHeight: 1.75, marginTop: 32 }}>{p}</p>)}

        <div style={{ marginTop: 48, padding: 24, background: "var(--card, #FFF9F0)", borderRadius: 18, border: "1px solid var(--line, #EADFD2)" }}>
          <b>Envie d'agir ?</b>
          <p style={{ marginTop: 8 }}>Trouvez un artisan, réservez une table ou lancez une mission directement sur Tadaa.</p>
          <Link href="/#artisans" className="btn btn-primary btn-sm" style={{ marginTop: 8, display: "inline-block" }}>Explorer le quartier</Link>
        </div>

        {others.length > 0 && (
          <div style={{ marginTop: 48 }}>
            <h2 style={{ fontSize: 22, marginBottom: 16 }}>À lire aussi</h2>
            <div className="blog-grid" style={{ padding: 0 }}>
              {others.map((a) => (
                <Link key={a.slug} href={`/blog/${a.slug}`} className="blog-card" style={{ textDecoration: "none", color: "inherit" }}>
                  <div className="blog-img" style={{ background: a.bg }}>{a.emoji}</div>
                  <div className="blog-body">
                    <span className="blog-tag">{a.tag}</span>
                    <h3 style={{ fontSize: 18 }}>{a.title}</h3>
                    <div className="blog-meta">{a.date} · {a.read} de lecture</div>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>
    </>
  );
}
