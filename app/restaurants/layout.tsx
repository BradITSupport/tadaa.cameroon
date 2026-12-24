import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Restaurants à Douala · Tadaa Cameroun",
  description: "Découvrez les restaurants et tables du coin à Douala : cuisine locale, menus du jour, horaires et réservation en ligne via Tadaa.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
