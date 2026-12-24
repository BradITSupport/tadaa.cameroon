import type { Metadata } from "next";
import { PROS } from "@/lib/data";
import { catalogLd } from "@/lib/jsonld";

export const metadata: Metadata = {
  title: "Services à domicile à Douala · Tadaa Cameroun",
  description: "Plombiers, électriciens, ménagères, gardes d'enfants et autres pros vérifiés à Douala. Demandez une mission, paiement Mobile Money protégé par la Garantie Tadaa.",
};

const ld = catalogLd('Services à domicile à Douala — Tadaa Cameroun', PROS.map((p) => ({ name: p.name, desc: `${p.name} — ${p.job}, dès ${p.priceFrom} FCFA` })));

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}<script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} /></>;
}
