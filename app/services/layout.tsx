import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Services à domicile à Douala · Tadaa Cameroun",
  description: "Plombiers, électriciens, ménagères, gardes d'enfants et autres pros vérifiés à Douala. Demandez une mission, paiement Mobile Money protégé par la Garantie Tadaa.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
