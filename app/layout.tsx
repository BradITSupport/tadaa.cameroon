import type { Metadata, Viewport } from "next";
import "./tokens.css";
import "./globals.css";
import "./mobile-depth.css";
import "./atelier.css";
import RegisterSW from "@/components/RegisterSW";
import ScrollRestore from "@/components/ScrollRestore";
import TiltLayer from "@/components/TiltLayer";

export const viewport: Viewport = {
  themeColor: "#F7F5F0",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
};

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "https://tadaa.cm"),
  title: "Tadaa Cameroun · Le bon pro, chez vous",
  description:
    "Ménage, coiffure, plomberie, aide à domicile, cuisine : trouvez le bon pro à Douala. Vous payez avant par Mobile Money, le pro est payé après votre code.",
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, statusBarStyle: "default", title: "Tadaa" },
  openGraph: {
    type: "website",
    locale: "fr_CM",
    siteName: "Tadaa Cameroun",
    title: "Tadaa Cameroun · Le bon pro, chez vous",
    description:
      "Trouvez le bon pro à Douala : ménage, coiffure, plomberie, aide à domicile. Paiement Mobile Money protégé.",
  },
  twitter: { card: "summary_large_image" },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  // suppressHydrationWarning : initLang pose lang avant hydratation
  // (localStorage), volontairement différent du SSR
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: "Tadaa Cameroun",
    url: process.env.NEXT_PUBLIC_SITE_URL ?? "https://tadaa.cm",
    description:
      "Marketplace de services à domicile, artisans, cuisine locale et événements du quartier à Douala, Cameroun. Paiement Mobile Money protégé par la Garantie Tadaa.",
    areaServed: { "@type": "City", name: "Douala" },
    address: { "@type": "PostalAddress", addressLocality: "Douala", addressCountry: "CM" },
  };
  return (
    <html lang="fr" suppressHydrationWarning>
      <head>
        <meta charSet="utf-8" />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link rel="preconnect" href="https://picsum.photos" />
        <link rel="dns-prefetch" href="https://picsum.photos" />
        <link
          href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,500;9..144,600;9..144,700&family=Inter:wght@400;500;600;700;800&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>
        {children}
        <ScrollRestore />
        <TiltLayer />
        <RegisterSW />
      </body>
    </html>
  );
}
