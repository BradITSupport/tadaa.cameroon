// Étoiles de notation avec demi-étoile (★ plein, ⯪ moitié, ☆ vide)
export default function Stars({ rating, style }: { rating: number; style?: React.CSSProperties }) {
  const clamped = Math.max(0, Math.min(5, rating));
  const full = Math.floor(clamped);
  const half = clamped - full >= 0.5 ? 1 : 0;
  const empty = 5 - full - half;
  return (
    <span className="stars" style={style} aria-label={`${clamped} sur 5 étoiles`}>
      {"★".repeat(full)}
      {half ? "⯪" : ""}
      {"☆".repeat(empty)}
    </span>
  );
}
