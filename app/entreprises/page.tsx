import type { Metadata } from "next";
import SubNav from "@/components/SubNav";

export const metadata: Metadata = {
  title: "Tadaa Entreprises · Pros vérifiés pour vos locaux",
  description: "Bureaux, restaurants, résidences : Tadaa Entreprises vous met en relation avec des pros vérifiés pour le ménage, l'entretien, la sécurité et les événements de votre structure à Douala.",
};

const OFFRES = [
  { e: "🧽", t: "Ménage & entretien", d: "Bureaux, commerces, résidences : équipes de pros formées, produits fournis, passages réguliers planifiés." },
  { e: "⚡", t: "Dépannage & installations", d: "Électricité, plomberie, peinture, climatisation : intervention sous devis, garantie Tadaa sur chaque chantier." },
  { e: "🍽️", t: "Restauration & événements", d: "Traiteurs et cuisiniers du quartier pour séminaires, lancements et réceptions : devis sur mesure." },
  { e: "🎉", t: "Événements d'entreprise", d: "Location de salle, animation,-logistique : les événements du quartier, version pro." },
];

const AVANTAGES = [
  { t: "Pros vérifiés et notés", d: "Chaque pro est vérifié et noté par les clients précédents. Vous voyez les avis avant de choisir." },
  { t: "Devis clair, paiement protégé", d: "Le montant est convenu avant l'intervention. Paiement Mobile Money bloqué, déblocage après validation." },
  { t: "Un interlocuteur unique", d: "Une mission, un code de suivi, un historique : tout est centralisé dans votre espace." },
];

export default function EntreprisesPage() {
  return (
    <>
      <SubNav current="/entreprises" />
      <section className="page-hero">
        <div className="wrap">
          <a href="/" className="btn btn-ghost btn-sm" style={{ marginBottom: 20 }}>← Retour à Tadaa</a>
          <span className="badge">Tadaa Entreprises</span>
          <h1>Vos locaux entre <em>bonnes mains</em></h1>
          <p>Bureaux, commerces et résidences : des pros vérifiés du quartier pour le ménage, l'entretien, la restauration et les événements de votre structure.</p>
        </div>
      </section>
      <div className="wrap" style={{ maxWidth: 960, paddingBottom: 60, display: "grid", gap: 20 }}>
        <div>
          <h2 style={{ fontSize: 22, marginBottom: 14 }}>Nos offres pour les entreprises</h2>
          <div className="card-grid">
            {OFFRES.map((o) => (
              <div key={o.t} className="mini-card" style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                <span style={{ fontSize: 30 }}>{o.e}</span>
                <strong style={{ fontSize: 16 }}>{o.t}</strong>
                <span className="mc-sub">{o.d}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="card" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 18, padding: 22 }}>
          {AVANTAGES.map((a) => (
            <div key={a.t} style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              <strong style={{ fontSize: 16 }}>✓ {a.t}</strong>
              <span className="muted" style={{ fontSize: 14 }}>{a.d}</span>
            </div>
          ))}
        </div>
        <div className="card" style={{ display: "flex", flexDirection: "column", gap: 10, padding: 24 }}>
          <strong style={{ fontSize: 20 }}>Comment démarrer ?</strong>
          <p className="muted" style={{ margin: 0, fontSize: 14, lineHeight: 1.7 }}>
            Décrivez votre besoin (surface, fréquence, budget) via une mission ou un message :
            les pros du quartier vous répondent avec des devis. Vous comparez, vous choisissez,
            vous validez à la fin du chantier avec le code de fin.
          </p>
          <div className="row" style={{ marginTop: 6 }}>
            <a className="btn btn-primary" href="/">Publier une mission</a>
            <a className="btn btn-ghost" href="/inscription">Créer un compte pro</a>
          </div>
        </div>
      </div>
    </>
  );
}
