import type { Metadata } from "next";
import Link from "next/link";
import Constellation from "@/components/Constellation";

export const metadata: Metadata = { title: "Drwintech · Plateforme multi-agent" };

const AGENTS = [
  { nom: "Stratège", role: "analyse le marché, définit la cible et rédige le brief de campagne", couleur: "#f0a94b" },
  { nom: "Créateur", role: "écrit les posts, scripts vidéo et calendriers éditoriaux", couleur: "#22b8cf" },
  { nom: "Designer", role: "prépare les consignes d'images, déclinées dans chaque format", couleur: "#f472b6" },
  { nom: "Analyste", role: "lit les statistiques des réseaux et propose un plan sur 30 jours", couleur: "#4ade80" },
  { nom: "Présentateur", role: "transforme un brief ou un rapport en présentation prête à projeter", couleur: "#a78bfa" },
  { nom: "Appels d'offres", role: "vérifie la conformité d'un dossier et rédige un premier jet de réponse", couleur: "#f0a94b" },
];

const ETAPES = [
  { titre: "Choisir un agent et un client", texte: "Un formulaire suffit : quel agent, pour quel client, avec quel objectif." },
  {
    titre: "L'agent lit la mémoire du client",
    texte: "Ton, interdictions, cible, publications passées : rien n'est écrit sans cette lecture.",
  },
  { titre: "Relire, corriger, valider", texte: "Le livrable reste un brouillon tant qu'une personne de l'équipe ne l'a pas validé." },
];

const GARDE_FOUS = [
  "Une interdiction de marque bloque le livrable au lieu d'être signalée après coup.",
  "Aucun chiffre inventé : l'analyste indique ce qui manque plutôt que de combler.",
  "Chaque production nomme la méthode utilisée, pour que la relecture sache quoi vérifier.",
  "Accès par compte personnel, sessions limitées dans le temps, connexions journalisées.",
];

export default function Accueil() {
  return (
    <div className="vitrine">
      <header className="vitrine-entete">
        <Link href="/" className="logo-marque" aria-label="Drwintech, accueil">
          <span className="dot" style={{ color: "#D97706", background: "#D97706" }} />
          DRWINTECH
        </Link>
        <Link href="/connexion" className="vitrine-bouton vitrine-bouton-secondaire">
          Se connecter
        </Link>
      </header>

      <main id="contenu" tabIndex={-1}>
        <section className="vitrine-hero" aria-labelledby="titre-hero">
          <div className="vitrine-hero-texte">
            <h1 id="titre-hero" className="vitrine-h1">
              Campagnes, réponses aux appels d&apos;offres et veille des marchés, produites par une équipe d&apos;agents.
            </h1>
            <p className="vitrine-chapo">
              La plateforme interne de Drwintech confie chaque tâche récurrente à un agent spécialisé, et garde
              l&apos;équipe aux commandes : rien ne part sans relecture.
            </p>
            <div className="flex flex-wrap gap-3 mt-8">
              <Link href="/connexion" className="vitrine-bouton">
                Se connecter
                <svg aria-hidden="true" width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M4 10h12M11 5l5 5-5 5" />
                </svg>
              </Link>
              <a href="#fonctionnement" className="vitrine-bouton vitrine-bouton-secondaire">
                Comment ça marche
              </a>
            </div>
          </div>
          <Constellation className="vitrine-visuel" />
        </section>

        <section className="vitrine-section vitrine-offre" aria-labelledby="titre-offre">
          <div className="vitrine-radar">
            <h2 id="titre-offre" className="vitrine-h2">
              Un radar qui lit les marchés publics à votre place
            </h2>
            <p>
              Chaque matin, le radar parcourt les avis d&apos;appel d&apos;offres et les plans de passation publiés en
              ligne, puis classe chaque marché selon son rapport avec nos métiers : cœur de métier, activité voisine
              ou lien faible.
            </p>
            <p>
              Les marchés réservés (gré à gré, sur invitation) sont écartés d&apos;office. Pour un marché retenu, un
              clic ouvre l&apos;agent Appels d&apos;offres avec la fiche déjà remplie.
            </p>
          </div>

          <div>
            <h2 className="vitrine-h3">Les agents</h2>
            <ul className="vitrine-agents">
              {AGENTS.map((a) => (
                <li key={a.nom}>
                  <span className="dot mt-2 shrink-0" style={{ color: a.couleur, background: a.couleur }} />
                  <span>
                    <strong>{a.nom}</strong> {a.role}.
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section id="fonctionnement" className="vitrine-section" aria-labelledby="titre-fonctionnement">
          <h2 id="titre-fonctionnement" className="vitrine-h2">
            Comment ça marche
          </h2>
          <ol className="vitrine-etapes">
            {ETAPES.map((e, i) => (
              <li key={e.titre}>
                <span className="vitrine-numero" aria-hidden="true">
                  {i + 1}
                </span>
                <h3 className="vitrine-h3">{e.titre}</h3>
                <p>{e.texte}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="vitrine-section vitrine-garde-fous" aria-labelledby="titre-garde-fous">
          <h2 id="titre-garde-fous" className="vitrine-h2">
            Des garde-fous, pas des promesses
          </h2>
          <ul>
            {GARDE_FOUS.map((g) => (
              <li key={g}>
                <svg aria-hidden="true" width="22" height="22" viewBox="0 0 22 22" fill="none" stroke="#4ade80" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="11" cy="11" r="9" strokeOpacity="0.5" />
                  <path d="M7 11.3l2.7 2.7L15 8.6" />
                </svg>
                <span>{g}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="vitrine-section vitrine-final" aria-labelledby="titre-final">
          <h2 id="titre-final" className="vitrine-h2">
            Vous faites partie de l&apos;équipe ?
          </h2>
          <p>Connectez-vous avec le compte personnel fourni par l&apos;administrateur.</p>
          <Link href="/connexion" className="vitrine-bouton mt-6">
            Se connecter
          </Link>
        </section>
      </main>

      <footer className="vitrine-pied">
        <p>© {new Date().getFullYear()} Drwintech SaaS Solutions · Porto-Novo, Bénin</p>
        <p>Plateforme interne, accès réservé.</p>
      </footer>
    </div>
  );
}
