import { ImageResponse } from "next/og";
import { OgCard } from "@/lib/og";

export const alt = "Tadaa Cameroun · Restaurants & tables du coin";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OgImage() {
  return new ImageResponse(
    <OgCard title="Restaurants & tables du coin" sub="Cuisine locale, menus du jour et réservation en ligne à Douala." chips={["Menus du jour", "Réservation en ligne", "Quartiers"]} accent="#0F5C4C" />,
    size
  );
}
