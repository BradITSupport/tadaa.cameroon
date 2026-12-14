export default function NotFound() {
  return (
    <section className="page-hero">
      <div className="wrap" style={{ maxWidth: 520, textAlign: "center" }}>
        <div style={{ fontSize: 72 }}>🧭</div>
        <h1>Page introuvable</h1>
        <p>Ce quartier n'existe pas… ou plus. Retournez à l'accueil pour retrouver vos marques.</p>
        <a href="/" className="btn btn-primary" style={{ marginTop: 16, display: "inline-block" }}>Retour à Tadaa</a>
      </div>
    </section>
  );
}
