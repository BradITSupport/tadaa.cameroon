import type { Metadata, Viewport } from "next";
import "./globals.css";
import RegisterSW from "@/components/RegisterSW";

export const viewport: Viewport = {
  themeColor: "#0A0A0A",
  width: "device-width",
  initialScale: 1,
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
  // suppressHydrationWarning : le script inline pose data-theme et initLang
  // pose lang avant hydratation (localStorage), volontairement différents du SSR
  return (
    <html lang="fr" suppressHydrationWarning>
      <head>
        <meta charSet="utf-8" />
        <script
          dangerouslySetInnerHTML={{
            __html: "try{var t=localStorage.getItem('tadaa-theme');document.documentElement.dataset.theme=t==='light'?'light':'dark'}catch(e){document.documentElement.dataset.theme='dark'}",
          }}
        />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link rel="preconnect" href="https://picsum.photos" />
        <link rel="dns-prefetch" href="https://picsum.photos" />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>
        {children}
        <RegisterSW />
      </body>
    </html>
  );
}
