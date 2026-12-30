type EditorialArtworkProps = {
  emoji: string;
  background: string;
  label: string;
  alt: string;
  src?: string;
  className?: string;
};

export default function EditorialArtwork({
  emoji,
  background,
  label,
  alt,
  src,
  className = "",
}: EditorialArtworkProps) {
  if (src) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img className={`editorial-photo ${className}`} src={src} alt={alt} loading="lazy" />;
  }

  return (
    <div className={`editorial-artwork ${className}`} style={{ background }} aria-hidden="true">
      <span className="editorial-artwork-kicker">{label}</span>
      <span className="editorial-artwork-symbol">{emoji}</span>
      <span className="editorial-artwork-origin">TADAA · DOUALA</span>
    </div>
  );
}
