import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import FormulaireConnexion from "@/components/FormulaireConnexion";
import { cheminRetourSur } from "@/lib/auth";
import { PHOTOS } from "@/assets/illustrations";

export const metadata: Metadata = { title: "Connexion · Drwintech" };

export default async function PageConnexion({ searchParams }: { searchParams: Promise<{ suite?: string | string[] }> }) {
  const { suite } = await searchParams;
  const retour = cheminRetourSur(Array.isArray(suite) ? suite[0] : suite);

  return (
    <div className="connexion">
      <aside className="connexion-marque" aria-label="Présentation">
        <Image
          src={PHOTOS.connexion.src}
          style={{ objectPosition: PHOTOS.connexion.position }}
          alt=""
          placeholder="blur"
          preload
          sizes="(min-width: 960px) 55vw, 1px"
          className="connexion-photo"
        />
        <div className="connexion-voile" aria-hidden="true" />
        <Link href="/" className="logo-marque connexion-logo">
          <span className="dot" style={{ color: "#D97706", background: "#D97706" }} />
          DRWINTECH
        </Link>
        <div className="connexion-bas">
          <div className="connexion-carte" aria-hidden="true">
            <span className="connexion-carte-pastille">Cœur de métier</span>
            <span className="connexion-carte-titre">Nouveau marché repéré par le radar</span>
            <span className="connexion-carte-texte">Fiche prête pour l&apos;agent Appels d&apos;offres</span>
          </div>
          <p className="connexion-accroche">
            Un orchestrateur, des agents spécialisés : chacun lit la fiche de marque du client avant d&apos;écrire.
          </p>
        </div>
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
