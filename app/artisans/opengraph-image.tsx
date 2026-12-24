import { ImageResponse } from "next/og";
import { OgCard } from "@/lib/og";

export const alt = "Tadaa Cameroun · Artisans & créations";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OgImage() {
  return new ImageResponse(
    <OgCard title="Artisans & créations" sub="Fait main, fait local : chaque création vient d’un artisan de Douala." chips={["Fait main", "Mobile Money", "Garantie Tadaa"]} accent="#C85A2B" />,
    size
  );
}
