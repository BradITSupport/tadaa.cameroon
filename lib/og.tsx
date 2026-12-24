// Carte OG éditoriale partagée (satori/ImageResponse) pour les sous-pages.
export function OgCard({ title, sub, chips, accent = "#0F5C4C" }: {
  title: string; sub: string; chips: string[]; accent?: string;
}) {
  return (
    <div
      style={{
        width: "100%", height: "100%", display: "flex", flexDirection: "column",
        justifyContent: "space-between", padding: 64, background: "#F7F5F0",
        color: "#0F172A", fontFamily: "sans-serif", position: "relative",
      }}
    >
      <div style={{
        position: "absolute", top: -180, right: -140, width: 520, height: 520,
        borderRadius: "50%", background: `radial-gradient(circle, ${accent}22, transparent 65%)`,
      }} />
      <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
        <div style={{
          width: 64, height: 64, borderRadius: 18, background: accent, color: "#FFFFFF",
          display: "flex", alignItems: "center", justifyContent: "center",
          fontSize: 40, fontWeight: 800,
        }}>T</div>
        <div style={{ fontSize: 34, fontWeight: 800, letterSpacing: -1, display: "flex" }}>
          Tadaa<span style={{ color: "#C85A2B" }}>.</span> Cameroun
        </div>
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
        <div style={{ fontSize: 56, fontWeight: 800, lineHeight: 1.12, letterSpacing: -2, maxWidth: 900 }}>
          {title}
        </div>
        <div style={{ fontSize: 26, color: "#475569", maxWidth: 820 }}>{sub}</div>
      </div>
      <div style={{ display: "flex", gap: 14 }}>
        {chips.map((t) => (
          <div key={t} style={{
            padding: "10px 18px", borderRadius: 999, border: "1px solid #E4E0D5",
            background: "#FFFFFF", color: accent, fontSize: 20, fontWeight: 600,
          }}>{t}</div>
        ))}
      </div>
    </div>
  );
}
