import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Mentions & contact · Tadaa",
  description: "Mentions légales, confidentialité et contact de Tadaa, la plateforme du quartier.",
};

export default function LegalPage() {
  return (
    <>
      <section className="page-hero">
        <div className="wrap">
          <a href="/" className="btn btn-ghost btn-sm" style={{ marginBottom: 20 }}>← Retour à Tadaa</a>
          <h1>Mentions <em>légales</em></h1>
          <p>La transparence, comme au quartier.</p>
        </div>
      </section>
      <div className="wrap" style={{ maxWidth: 860, paddingBottom: 60, display: "grid", gap: 20 }}>
        <div className="mini-card">
          <h2 style={{ fontSize: 20, marginBottom: 10 }}>Éditeur du site</h2>
          <p className="mc-sub" style={{ fontSize: 14, lineHeight: 1.7 }}>
            Tadaa est une plateforme de démonstration éditée par l'équipe du quartier.
            Les artisans, restaurants, événements et professionnels présentés sont des profils fictifs
            utilisés à des fins illustratives. Aucune transaction réelle n'est effectuée sur ce site.
          </p>
        </div>
        <div className="mini-card" id="confidentialite">
          <h2 style={{ fontSize: 20, marginBottom: 10 }}>Confidentialité</h2>
          <p className="mc-sub" style={{ fontSize: 14, lineHeight: 1.7 }}>
            Vos favoris, panier, missions, billets, avis et préférences de quartier sont conservés
            dans le stockage local de votre navigateur (localStorage). Les missions publiées via le
            formulaire sont transmises à notre API de démonstration et conservées dans un fichier
            local au serveur. La newsletter est une démonstration : les adresses restent dans votre
            navigateur et ne sont jamais envoyées ni revendues.
          </p>
        </div>
        <div className="mini-card" id="contact">
          <h2 style={{ fontSize: 20, marginBottom: 10 }}>Nous contacter</h2>
          <p className="mc-sub" style={{ fontSize: 14, lineHeight: 1.7 }}>
            Une question, une suggestion, une envie de rejoindre Tadaa comme pro ou artisan ?
            Écrivez-nous à <b>bonjour@yeye-quartier.cm</b> ou passez directement au
            marché artisanal le dimanche matin, on y est toujours.
          </p>
        </div>
      </div>
    </>
  );
}
