import type { Metadata, Viewport } from "next";
import "./globals.css";
import RegisterSW from "@/components/RegisterSW";

export const viewport: Viewport = {
  themeColor: "#E76F51",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "https://tadaa.cm"),
  title: "Tadaa Cameroun · La bonne vie du quartier",
  description:
    "Artisans, restaurants, événements et services à domicile : tout le quartier réuni sur une seule plateforme conviviale.",
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, statusBarStyle: "default", title: "Tadaa" },
  openGraph: {
    type: "website",
    locale: "fr_CM",
    siteName: "Tadaa Cameroun",
    title: "Tadaa Cameroun · La bonne vie du quartier",
    description:
      "Artisans, restaurants, événements et services à domicile : tout le quartier réuni sur une seule plateforme.",
  },
  twitter: { card: "summary_large_image" },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  // suppressHydrationWarning : le script inline pose data-theme et initLang
  // pose lang avant hydratation (localStorage), volontairement différents du SSR
  return (
    <html lang="fr" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: "try{var t=localStorage.getItem('tadaa-theme')||localStorage.getItem('yeye-theme');document.documentElement.dataset.theme=t==='dark'?'dark':'light'}catch(e){}",
          }}
        />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link rel="preconnect" href="https://picsum.photos" />
        <link rel="dns-prefetch" href="https://picsum.photos" />
        <link
          href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,500;9..144,600;9..144,700&family=Nunito:wght@400;600;700;800&display=swap"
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
