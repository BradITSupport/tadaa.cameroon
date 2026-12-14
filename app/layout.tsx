import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Yéyé — La bonne vie du quartier",
  description:
    "Artisans, restaurants, événements et services à domicile : tout le quartier réuni sur une seule plateforme conviviale.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="fr">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,500;9..144,600;9..144,700&family=Nunito:wght@400;600;700;800&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
