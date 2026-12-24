import type { Metadata } from "next";
import { RESTAURANTS } from "@/lib/data";
import { catalogLd } from "@/lib/jsonld";

export const metadata: Metadata = {
  title: "Restaurants à Douala · Tadaa Cameroun",
  description: "Découvrez les restaurants et tables du coin à Douala : cuisine locale, menus du jour, horaires et réservation en ligne via Tadaa.",
};

const ld = catalogLd('Restaurants à Douala — Tadaa Cameroun', RESTAURANTS.map((r) => ({ name: r.name, desc: `${r.name} — ${r.cuisine}, ${r.open}` })));

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}<script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} /></>;
}
