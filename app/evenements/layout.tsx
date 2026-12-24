import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Événements à Douala · Tadaa Cameroun",
  description: "L'agenda des événements du quartier à Douala : concerts, marchés, animations. Réservez votre place ou votre billet en ligne via Tadaa.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
