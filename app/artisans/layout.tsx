import type { Metadata } from "next";
import { ARTISANS } from "@/lib/data";
import { catalogLd } from "@/lib/jsonld";

export const metadata: Metadata = {
  title: "Artisans & créations à Douala · Tadaa Cameroun",
  description: "Artisans, créateurs et produits faits main à Douala : tissage, poterie, savon, mode. Commandez en ligne, paiement Mobile Money protégé par la Garantie Tadaa.",
};

const ld = catalogLd('Artisans et créations à Douala — Tadaa Cameroun', ARTISANS.map((a) => ({ name: a.name, desc: `${a.name} — ${a.craft}, ${a.priceLabel}` })));

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}<script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} /></>;
}
