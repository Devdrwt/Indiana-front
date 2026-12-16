import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Drwintech · Plateforme multi-agent",
  description: "Production marketing, appels d'offres et veille des marchés publics, pilotés par des agents spécialisés.",
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="fr">
      <body>
        <a href="#contenu" className="skip-link">
          Aller au contenu
        </a>
        {children}
      </body>
    </html>
  );
}
