import { ImageResponse } from "next/og";
import { OgCard } from "@/lib/og";

export const alt = "Tadaa Cameroun · Services à domicile";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OgImage() {
  return new ImageResponse(
    <OgCard title="Services à domicile" sub="Pros vérifiés : ménage, plomberie, électricité, couture, garde d’enfants." chips={["Pros vérifiés", "Paiement bloqué", "Code de fin"]} accent="#0F5C4C" />,
    size
  );
}
