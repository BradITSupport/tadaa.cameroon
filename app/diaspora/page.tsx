import type { Metadata } from "next";
import SubNav from "@/components/SubNav";

export const metadata: Metadata = {
  title: "Tadaa Diaspora · Pour vos proches à Douala",
  description: "Vous vivez à l'étranger ? Commandez, offrez et envoyez de l'argent à vos proches à Douala via Tadaa : artisans, cuisine, services et événements du quartier.",
};

const ETAPES = [
  { n: "1", t: "Vous commandez depuis l'étranger", d: "Artisan, plat cuisiné, pressing, garde d'enfant : vous choisissez et payez en ligne, où que vous soyez." },
  { n: "2", t: "Le proche à Douala confirme", d: "Votre famille ou votre ami reçoit la commande, valide le code de fin et reçoit le service ou le produit." },
  { n: "3", t: "Vous êtes protégé", d: "Paiement Mobile Money bloqué : le prestataire n'est payé qu'après le code de fin. Absent ou litige ? Remboursement." },
];

const IDEES = [
  { e: "🎁", t: "Offrir sans se déplacer", d: "Un panier de savons, un tissage, un bouquet : le cadeau arrive à Douala, préparé par les artisans du quartier." },
  { e: "🏠", t: "Entretenir la maison familiale", d: "Ménage régulier, plomberie, électricité : vos proches font appel à des pros vérifiés, vous suivez tout depuis l'étranger." },
  { e: "🍲", t: "Nourrir ceux qui restent", d: "Repas du jour, traiteur pour événements familiaux : la cuisine du quartier, livrée ou à emporter." },
  { e: "👶", t: "Garde et soutien scolaire", d: "Garde d'enfants, cours particuliers : confiez vos proches à des pros notés par les voisins." },
];

export default function DiasporaPage() {
  return (
    <>
      <SubNav current="/diaspora" />
      <section className="page-hero">
        <div className="wrap">
          <a href="/" className="btn btn-ghost btn-sm" style={{ marginBottom: 20 }}>← Retour à Tadaa</a>
          <span className="badge gold">Tadaa Diaspora</span>
          <h1>Votre famille à Douala, <em>entre de bonnes mains</em></h1>
          <p>Commandez, offrez et envoyez de l'argent à vos proches : artisans, cuisine, services et événements, payés en Mobile Money et protégés par la Garantie Tadaa.</p>
        </div>
      </section>
      <div className="wrap" style={{ maxWidth: 960, paddingBottom: 60, display: "grid", gap: 20 }}>
        <div className="card" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 18, padding: 22 }}>
          {ETAPES.map((e) => (
            <div key={e.n} style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              <span className="badge gold" style={{ alignSelf: "flex-start" }}>{e.n}</span>
              <strong style={{ fontSize: 16 }}>{e.t}</strong>
              <span className="muted" style={{ fontSize: 14 }}>{e.d}</span>
            </div>
          ))}
        </div>
        <div>
          <h2 style={{ fontSize: 22, marginBottom: 14 }}>Idées de commandes pour vos proches</h2>
          <div className="card-grid">
            {IDEES.map((i) => (
              <div key={i.t} className="mini-card" style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                <span style={{ fontSize: 30 }}>{i.e}</span>
                <strong style={{ fontSize: 16 }}>{i.t}</strong>
                <span className="mc-sub">{i.d}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="card" style={{ borderColor: "var(--gold)", display: "flex", flexDirection: "column", gap: 10, padding: 24 }}>
          <strong style={{ fontSize: 20 }}>La Garantie Tadaa, même depuis l'étranger</strong>
          <p className="muted" style={{ margin: 0, fontSize: 14, lineHeight: 1.7 }}>
            Votre paiement MTN MoMo ou Orange Money reste bloqué chez notre partenaire agréé.
            Le pro n'est payé qu'après le code de fin validé par votre proche. Pro absent ou travail non fait : remboursement intégral ou autre pro envoyé, au choix.
          </p>
          <div className="row" style={{ marginTop: 6 }}>
            <a className="btn btn-primary" href="/">Explorer le quartier</a>
            <a className="btn btn-ghost" href="/#services">Voir les services à domicile</a>
          </div>
        </div>
      </div>
    </>
  );
}
