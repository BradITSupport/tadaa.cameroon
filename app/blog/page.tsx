import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Le blog · Yéyé",
  description: "Conseils, recettes et bons plans du quartier.",
};

const ARTICLES = [
  {
    tag: "Bons plans",
    emoji: "🧺",
    bg: "linear-gradient(135deg,#F7DC9A,#F4A261)",
    title: "5 marchés du coin où dénicher des trésors",
    excerpt: "Du marché artisanal du dimanche à la ruelle des fripiers : notre guide pour acheter local sans se tromper.",
    date: "12 déc. 2026",
    read: "4 min",
  },
  {
    tag: "Recettes",
    emoji: "🍲",
    bg: "linear-gradient(135deg,#FBE3EA,#E76F51)",
    title: "Le ndolé parfait : les erreurs à éviter",
    excerpt: "Feuilles trop cuites, arachides brûlées, proportions fausses : les secrets des cuisinières du quartier.",
    date: "5 déc. 2026",
    read: "6 min",
  },
  {
    tag: "Vie de quartier",
    emoji: "⚽",
    bg: "linear-gradient(135deg,#DCEAF7,#8FB8DE)",
    title: "Tournoi de foot : comment rejoindre une équipe",
    excerpt: "Recrutement ouvert tous les dimanches à 16h. Voici comment s'inscrire et ce qu'il faut apporter.",
    date: "28 nov. 2026",
    read: "3 min",
  },
];

export default function BlogPage() {
  return (
    <>
      <section className="blog-hero">
        <div className="wrap">
          <a href="/" className="btn btn-ghost btn-sm" style={{ marginBottom: 20 }}>← Retour à Yéyé</a>
          <h1>Le blog <em>du quartier</em></h1>
          <p>Conseils, recettes et bons plans, écrits par ceux qui vivent ici.</p>
        </div>
      </section>
      <div className="wrap blog-grid">
        {ARTICLES.map((a) => (
          <article className="blog-card" key={a.title}>
            <div className="blog-img" style={{ background: a.bg }}>{a.emoji}</div>
            <div className="blog-body">
              <span className="blog-tag">{a.tag}</span>
              <h2>{a.title}</h2>
              <p>{a.excerpt}</p>
              <div className="blog-meta">{a.date} · {a.read} de lecture</div>
            </div>
          </article>
        ))}
      </div>
    </>
  );
}
