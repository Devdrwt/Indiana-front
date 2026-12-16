import type { Metadata } from "next";
import Link from "next/link";
import Constellation from "@/components/Constellation";
import FormulaireConnexion from "@/components/FormulaireConnexion";
import { cheminRetourSur } from "@/lib/auth";

export const metadata: Metadata = { title: "Connexion · Drwintech" };

export default async function PageConnexion({ searchParams }: { searchParams: Promise<{ suite?: string | string[] }> }) {
  const { suite } = await searchParams;
  const retour = cheminRetourSur(Array.isArray(suite) ? suite[0] : suite);

  return (
    <div className="connexion">
      <aside className="connexion-marque" aria-label="Présentation">
        <Link href="/" className="logo-marque">
          <span className="dot" style={{ color: "#D97706", background: "#D97706" }} />
          DRWINTECH
        </Link>
        <Constellation className="connexion-visuel" />
        <p className="connexion-accroche">
          Un orchestrateur, des agents spécialisés : chacun lit la fiche de marque du client avant d&apos;écrire.
        </p>
      </aside>

      <main id="contenu" tabIndex={-1} className="connexion-panneau">
        <div className="connexion-boite">
          <h1 className="connexion-titre">Connexion</h1>
          <p className="connexion-intro">Accès réservé aux équipes Drwintech, avec un compte personnel.</p>
          <FormulaireConnexion suite={retour} />
          <p className="mt-8">
            <Link href="/" className="connexion-lien">
              Revenir à l&apos;accueil
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
}
