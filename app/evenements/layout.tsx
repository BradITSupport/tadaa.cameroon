import type { Metadata } from "next";
import { EVENTS } from "@/lib/data";
import { catalogLd } from "@/lib/jsonld";

export const metadata: Metadata = {
  title: "Événements à Douala · Tadaa Cameroun",
  description: "L'agenda des événements du quartier à Douala : concerts, marchés, animations. Réservez votre place ou votre billet en ligne via Tadaa.",
};

const ld = catalogLd('Événements à Douala — Tadaa Cameroun', EVENTS.map((e) => ({ name: e.title, desc: `${e.day} ${e.month}, ${e.time}, ${e.where}` })));

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}<script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} /></>;
}
