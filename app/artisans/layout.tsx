import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Artisans & créations à Douala · Tadaa Cameroun",
  description: "Artisans, créateurs et produits faits main à Douala : tissage, poterie, savon, mode. Commandez en ligne, paiement Mobile Money protégé par la Garantie Tadaa.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
