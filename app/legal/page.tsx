import type { Metadata } from "next";
import SubNav from "@/components/SubNav";

export const metadata: Metadata = {
  title: "Mentions & contact · Tadaa",
  description: "Mentions légales, confidentialité et contact de Tadaa, la plateforme du quartier.",
};

export default function LegalPage() {
  return (
    <>
      <SubNav current="/legal" />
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
            Tadaa est une plateforme éditée par l'équipe du quartier, qui met en relation
            les habitants de Douala avec les artisans, cuisiniers, événements et professionnels
            du coin. Les commandes, réservations, billets et missions transitent par nos serveurs
            et sont confirmés par les prestataires ; les paiements Mobile Money sont traités par
            notre partenaire de paiement agréé.
          </p>
        </div>
        <div className="mini-card" id="confidentialite">
          <h2 style={{ fontSize: 20, marginBottom: 10 }}>Confidentialité</h2>
          <p className="mc-sub" style={{ fontSize: 14, lineHeight: 1.7 }}>
            Vos favoris, panier et préférences de quartier sont conservés dans le stockage local
            de votre navigateur (localStorage). Vos missions, commandes, réservations, billets, avis
            et notifications sont enregistrés sur nos serveurs pour alimenter votre espace personnel.
            La newsletter est un service opt-in : les adresses ne sont utilisées que pour vous
            envoyer les nouveautés du quartier et ne sont jamais revendues.
          </p>
        </div>
        <div className="mini-card" id="contact">
          <h2 style={{ fontSize: 20, marginBottom: 10 }}>Nous contacter</h2>
          <p className="mc-sub" style={{ fontSize: 14, lineHeight: 1.7 }}>
            Une question, une suggestion, une envie de rejoindre Tadaa comme pro ou artisan ?
            Écrivez-nous à <b>bonjour@tadaa.cm</b> ou passez directement au
            marché artisanal le dimanche matin, on y est toujours.
          </p>
        </div>
      </div>
    </>
  );
}
