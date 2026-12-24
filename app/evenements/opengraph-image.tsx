import { ImageResponse } from "next/og";
import { OgCard } from "@/lib/og";

export const alt = "Tadaa Cameroun · Événements du quartier";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OgImage() {
  return new ImageResponse(
    <OgCard title="Événements du quartier" sub="Concerts, marchés et animations : l’agenda de Douala, réservé en ligne." chips={["Agenda", "Billetterie", "RSVP"]} accent="#1E3A5F" />,
    size
  );
}
