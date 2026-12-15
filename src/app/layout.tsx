import type { Metadata } from "next";
import "./globals.css";
import Sidebar from "@/components/Sidebar";

export const metadata: Metadata = {
  title: "Drwintech Multi-Agent Platform",
  description: "Dashboard de pilotage de la chaîne d'agents Drwintech",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="fr">
      <body>
        <a href="#contenu" className="skip-link">
          Aller au contenu
        </a>
        <div className="flex min-h-screen">
          <Sidebar />
          <main id="contenu" tabIndex={-1} className="flex-1 p-8 md:p-10 max-w-[1400px]">
            {children}
          </main>
        </div>
      </body>
    </html>
  );
}
