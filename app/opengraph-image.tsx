import { ImageResponse } from "next/og";

export const alt = "Tadaa Cameroun · Le bon pro, chez vous";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// Image Open Graph dynamique : carte éditoriale ivoire aux couleurs Tadaa,
// générée au build et servie sur /opengraph-image.
export default function OgImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: 64,
          background: "#F7F5F0",
          color: "#0F172A",
          fontFamily: "sans-serif",
          position: "relative",
        }}
      >
        <div
          style={{
            position: "absolute",
            top: -180,
            right: -140,
            width: 520,
            height: 520,
            borderRadius: "50%",
            background: "radial-gradient(circle, rgba(15,92,76,0.14), transparent 65%)",
          }}
        />
        <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
          <div
            style={{
              width: 64,
              height: 64,
              borderRadius: 18,
              background: "#0F5C4C",
              color: "#FFFFFF",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 40,
              fontWeight: 800,
            }}
          >
            T
          </div>
          <div style={{ fontSize: 34, fontWeight: 800, letterSpacing: -1, display: "flex" }}>
            Tadaa<span style={{ color: "#C85A2B" }}>.</span> Cameroun
          </div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          <div style={{ fontSize: 56, fontWeight: 800, lineHeight: 1.12, letterSpacing: -2, maxWidth: 900 }}>
            Le bon pro, chez vous.
          </div>
          <div style={{ fontSize: 26, color: "#475569", maxWidth: 820 }}>
            Ménage, coiffure, plomberie, aide à domicile : le quartier entier, au même endroit.
          </div>
        </div>
        <div style={{ display: "flex", gap: 14 }}>
          {["Pros vérifiés", "Paiement Mobile Money", "Avis 100 % locaux"].map((t) => (
            <div
              key={t}
              style={{
                padding: "10px 18px",
                borderRadius: 999,
                border: "1px solid #E4E0D5",
                background: "#FFFFFF",
                color: "#0F5C4C",
                fontSize: 20,
                fontWeight: 600,
              }}
            >
              {t}
            </div>
          ))}
        </div>
      </div>
    ),
    size
  );
}
