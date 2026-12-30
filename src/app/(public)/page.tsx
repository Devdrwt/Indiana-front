import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import CarteAfrique from "@/components/CarteAfrique";
import { PHOTOS } from "@/assets/illustrations";

export const metadata: Metadata = { title: "Drwintech · Plateforme multi-agent" };

/* Icônes au trait, 24 px, décoratives (le texte voisin porte le sens). */
function Icone({ d, className = "" }: { d: string; className?: string }) {
  return (
    <svg aria-hidden="true" focusable="false" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d={d} />
    </svg>
  );
}
const IC = {
  radar: "M12 12l6-6M12 3a9 9 0 1 0 9 9M12 7a5 5 0 1 0 5 5M12 12h.01",
  dossier: "M9 12h6M9 16h6M7 3h7l5 5v12a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1zM14 3v5h5",
  plume: "M4 20l4-1 11-11a2.8 2.8 0 0 0-4-4L4 15l-1 4zM13.5 6.5l4 4",
  ecran: "M3 4h18v12H3zM8 20h8M12 16v4M7 12l3-3 2 2 4-4",
  cible: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM12 12h.01",
  graphe: "M4 20V10M10 20V4M16 20v-7M22 20H2",
  balance: "M12 3v18M5 21h14M5 7l-3 7a3 3 0 0 0 6 0L5 7zM19 7l-3 7a3 3 0 0 0 6 0l-3-7zM5 7h14",
  coche: "M5 12.5l4.2 4.2L19 7",
  fleche: "M4 12h16M14 6l6 6-6 6",
};

const SERVICES = [
  {
    titre: "Radar des marchés publics",
    texte: "Chaque matin, les avis et plans de passation sont lus puis classés selon leur rapport avec nos métiers.",
    icone: IC.radar,
    phare: true,
  },
  {
    titre: "Réponses aux appels d'offres",
    texte: "Matrice de conformité et premier jet de réponse, à partir de la fiche du marché.",
    icone: IC.dossier,
  },
  {
    titre: "Campagnes marketing",
    texte: "Brief, posts, scripts vidéo et consignes d'images, dans le ton de chaque client.",
    icone: IC.plume,
  },
  {
    titre: "Présentations",
    texte: "Un brief ou un rapport devient une présentation prête à projeter, au format Drwintech.",
    icone: IC.ecran,
  },
];

const POLES = [
  {
    titre: "Marketing",
    texte: "Le Stratège définit la cible et le brief, le Créateur écrit, le Designer prépare les images.",
    icone: IC.cible,
  },
  {
    titre: "Analyse",
    texte: "L'Analyste lit les statistiques des réseaux et propose un plan sur 30 jours, sans inventer de chiffre.",
    icone: IC.graphe,
  },
  {
    titre: "Marchés et dossiers",
    texte: "Les agents Appels d'offres et Cahier des charges vérifient la conformité et rédigent les pièces.",
    icone: IC.balance,
  },
];

const GARDE_FOUS = [
  "Une interdiction de marque bloque le livrable, au lieu d'être signalée après coup.",
  "Aucun chiffre inventé : l'Analyste indique ce qui manque plutôt que de combler.",
  "Chaque production nomme sa méthode, pour que la relecture sache quoi vérifier.",
  "Accès par compte personnel, sessions limitées dans le temps, connexions journalisées.",
];

const ETAPES = [
  { titre: "Choisir un agent et un client", texte: "Un formulaire suffit : quel agent, pour quel client, avec quel objectif." },
  { titre: "L'agent lit la mémoire du client", texte: "Ton, interdictions, cible, publications passées : rien n'est écrit sans cette lecture." },
  { titre: "Relire, corriger, valider", texte: "Le livrable reste un brouillon tant qu'une personne de l'équipe ne l'a pas validé." },
];

function Logo() {
  return (
    <Link href="/" className="logo-marque" aria-label="Drwintech, accueil">
      <span className="dot" style={{ color: "#D97706", background: "#D97706" }} />
      DRWINTECH
    </Link>
  );
}

export default function Accueil() {
  return (
    <div className="v">
      {/* ---------- Hero (navy) ---------- */}
      <div className="v-hero-fond">
        <header className="v-conteneur v-entete">
          <Logo />
          <nav aria-label="Sections de la page" className="v-nav">
            <a href="#services">Services</a>
            <a href="#agents">Agents</a>
            <a href="#radar">Radar</a>
            <a href="#garde-fous">Garde-fous</a>
          </nav>
          <Link href="/connexion" className="v-btn v-btn-or v-btn-petit">
            Se connecter
          </Link>
        </header>

        <main id="contenu" tabIndex={-1}>
          <section className="v-conteneur v-hero" aria-labelledby="titre-hero">
            <div>
              <h1 id="titre-hero" className="v-h1">
                Les marchés repérés,
                <span className="v-h1-accent"> les réponses préparées.</span>
              </h1>
              <p className="v-chapo">
                La plateforme interne de Drwintech confie la veille des appels d&apos;offres, les campagnes et les
                dossiers à une équipe d&apos;agents spécialisés. L&apos;équipe garde la main : rien ne part sans
                relecture.
              </p>
              <div className="v-actions">
                <Link href="/connexion" className="v-btn v-btn-or">
                  Se connecter
                  <Icone d={IC.fleche} />
                </Link>
                <a href="#fonctionnement" className="v-btn v-btn-contour">
                  Comment ça marche
                </a>
              </div>
              <p className="v-rassure">
                <Icone d={IC.coche} className="v-rassure-icone" />
                Accès réservé aux équipes, avec un compte personnel.
              </p>
            </div>

            <div className="v-hero-visuel">
              <div className="v-cadre v-cadre-hero">
                <Image
                  src={PHOTOS.hero.src}
                  style={{ objectPosition: PHOTOS.hero.position }}
                  alt={PHOTOS.hero.alt}
                  placeholder="blur"
                  preload
                  fetchPriority="high"
                  sizes="(min-width: 960px) 460px, 90vw"
                  className="v-photo"
                />
              </div>
              {/* Fragments d'interface : illustrations, pas des données. */}
              <div className="v-flottant v-flottant-a" aria-hidden="true">
                <span className="v-flottant-icone">
                  <Icone d={IC.radar} />
                </span>
                <span>
                  <span className="v-flottant-titre">Radar du matin</span>
                  <span className="v-flottant-texte">Nouveaux marchés classés</span>
                </span>
              </div>
              <div className="v-flottant v-flottant-b" aria-hidden="true">
                <span className="v-pastille">Cœur de métier</span>
                <span className="v-flottant-titre">Plateforme numérique de gestion</span>
                <span className="v-barres">
                  <span style={{ height: "45%" }} />
                  <span style={{ height: "70%" }} />
                  <span style={{ height: "55%" }} />
                  <span style={{ height: "90%" }} />
                </span>
              </div>
              <div className="v-flottant v-flottant-c" aria-hidden="true">
                <span className="v-flottant-titre">Clôture</span>
                <span className="v-flottant-grand">J − 5</span>
                <span className="v-flottant-texte">Dossier en préparation</span>
              </div>
            </div>
          </section>

          <div className="v-bande" aria-label="En bref">
            <ul className="v-conteneur v-bande-liste">
              <li><strong>6 h</strong> passage quotidien du radar, heure de Porto-Novo</li>
              <li><strong>11 agents</strong> spécialisés, coordonnés par un orchestrateur</li>
              <li><strong>Relecture</strong> par l&apos;équipe avant toute validation</li>
            </ul>
          </div>
        </main>
      </div>

      {/* ---------- Services (clair) ---------- */}
      <section id="services" className="v-clair v-section" aria-labelledby="titre-services">
        <div className="v-conteneur">
          <div className="v-tete-section">
            <h2 id="titre-services" className="v-h2">
              <span className="v-accent">De la veille</span> à la réponse
            </h2>
            <p className="v-intro">
              Quatre chantiers récurrents, chacun confié à des agents qui lisent la fiche du client avant d&apos;écrire
              une ligne.
            </p>
          </div>
          <ul className="v-services">
            {SERVICES.map((s) => (
              <li key={s.titre} className={`v-service ${s.phare ? "v-service-phare" : ""}`}>
                <span className="v-service-icone">
                  <Icone d={s.icone} />
                </span>
                <h3 className="v-h3">{s.titre}</h3>
                <p>{s.texte}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ---------- Agents (clair) ---------- */}
      <section id="agents" className="v-clair v-section v-section-serree" aria-labelledby="titre-agents">
        <div className="v-conteneur">
          <div className="v-tete-centre">
            <h2 id="titre-agents" className="v-h2">Une équipe d&apos;agents, un seul chef d&apos;orchestre</h2>
            <p className="v-intro">
              L&apos;orchestrateur répartit le travail et consolide, sans jamais rédiger lui-même. Chaque agent a un
              rôle précis et une méthode nommée.
            </p>
          </div>

          <div className="v-duo">
            <div className="v-duo-visuel">
              <div className="v-cadre v-cadre-teinte">
                <Image src={PHOTOS.agents.src}
                  style={{ objectPosition: PHOTOS.agents.position }} alt={PHOTOS.agents.alt} placeholder="blur" sizes="(min-width: 960px) 440px, 90vw" className="v-photo" />
              </div>
              <div className="v-fiche" aria-hidden="true">
                <span className="v-fiche-titre">Fiche du marché</span>
                <span className="v-fiche-ligne"><span>Pertinence</span><strong>Cœur de métier</strong></span>
                <span className="v-fiche-ligne"><span>Procédure</span><strong>Appel ouvert</strong></span>
                <span className="v-fiche-ligne"><span>Clôture</span><strong>Dans 5 jours</strong></span>
                <span className="v-fiche-bouton">Préparer la réponse</span>
              </div>
            </div>

            <ul className="v-poles">
              {POLES.map((p) => (
                <li key={p.titre}>
                  <span className="v-pole-icone">
                    <Icone d={p.icone} />
                  </span>
                  <div>
                    <h3 className="v-h3">{p.titre}</h3>
                    <p>{p.texte}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* ---------- Radar (sombre) ---------- */}
      <section id="radar" className="v-sombre v-section" aria-labelledby="titre-radar">
        <div className="v-conteneur">
          <div className="v-tete-section">
            <h2 id="titre-radar" className="v-h2">
              <span className="v-accent-clair">Le radar lit les marchés</span> là où ils sont publiés
            </h2>
            <div>
              <p className="v-intro">
                Le radar parcourt les portails d&apos;achat public et écarte d&apos;office les marchés réservés (gré à
                gré, sur invitation). Un marché retenu ouvre l&apos;agent Appels d&apos;offres avec la fiche déjà
                remplie.
              </p>
            </div>
          </div>
          <div className="v-carte">
            <CarteAfrique />
            <ul className="v-legende">
              <li>
                <span className="v-legende-point" style={{ background: "#f0a94b" }} aria-hidden="true" />
                <span>
                  <strong>Rwanda</strong> : portail public Umucyo et Job in Rwanda (secteur privé), sources actives
                </span>
              </li>
              <li>
                <span className="v-legende-point" style={{ background: "#22b8cf" }} aria-hidden="true" />
                <span>
                  <strong>Bénin</strong> : siège de Drwintech, à Porto-Novo
                </span>
              </li>
              <li className="v-legende-discret">D&apos;autres portails sont à l&apos;étude.</li>
            </ul>
          </div>
        </div>
      </section>

      {/* ---------- Garde-fous (clair) ---------- */}
      <section id="garde-fous" className="v-clair v-section" aria-labelledby="titre-garde-fous">
        <div className="v-conteneur v-duo v-duo-inverse">
          <div>
            <h2 id="titre-garde-fous" className="v-h2">
              <span className="v-accent">Des garde-fous,</span> pas des promesses
            </h2>
            <p className="v-intro">
              Les règles de marque et de méthode sont vérifiées au moment de l&apos;écriture, pas en relecture.
            </p>
            <ul className="v-coches">
              {GARDE_FOUS.map((g) => (
                <li key={g}>
                  <span className="v-coche" aria-hidden="true">
                    <Icone d={IC.coche} />
                  </span>
                  {g}
                </li>
              ))}
            </ul>
            <Link href="/connexion" className="v-btn v-btn-navy">
              Se connecter
            </Link>
          </div>
          <div className="v-duo-visuel">
            <div className="v-cadre v-cadre-teinte">
              <Image src={PHOTOS.equipe.src}
                  style={{ objectPosition: PHOTOS.equipe.position }} alt={PHOTOS.equipe.alt} placeholder="blur" sizes="(min-width: 960px) 480px, 90vw" className="v-photo" />
            </div>
            <div className="v-puce v-puce-a" aria-hidden="true">
              <span className="v-puce-statut v-puce-brouillon">Brouillon</span>
              <Icone d={IC.fleche} />
              <span className="v-puce-statut v-puce-valide">Validé</span>
            </div>
            <div className="v-puce v-puce-b" aria-hidden="true">
              <Icone d={IC.coche} />
              Fiche de marque lue
            </div>
          </div>
        </div>
      </section>

      {/* ---------- Fonctionnement (clair) ---------- */}
      <section id="fonctionnement" className="v-clair v-section v-section-serree" aria-labelledby="titre-fonctionnement">
        <div className="v-conteneur">
          <div className="v-tete-centre">
            <h2 id="titre-fonctionnement" className="v-h2">
              <span className="v-accent">Comment</span> ça marche
            </h2>
          </div>
          <ol className="v-etapes">
            {ETAPES.map((e, i) => (
              <li key={e.titre}>
                <span className="v-etape-numero" aria-hidden="true">{i + 1}</span>
                <h3 className="v-h3">{e.titre}</h3>
                <p>{e.texte}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* ---------- Appel final + pied (sombre) ---------- */}
      <div className="v-final-fond">
        <section className="v-conteneur" aria-labelledby="titre-final">
          <div className="v-final">
            <div className="v-final-texte">
              <h2 id="titre-final" className="v-h2">Vous faites partie de l&apos;équipe ?</h2>
              <p>Connectez-vous avec le compte personnel fourni par l&apos;administrateur.</p>
              <Link href="/connexion" className="v-btn v-btn-or">
                Se connecter
                <Icone d={IC.fleche} />
              </Link>
            </div>
            <div className="v-final-visuel">
              <Image src={PHOTOS.final.src}
                  style={{ objectPosition: PHOTOS.final.position }} alt="" placeholder="blur" sizes="(min-width: 960px) 420px, 1px" className="v-photo" />
            </div>
          </div>
        </section>

        <footer className="v-conteneur v-pied">
          <div className="v-pied-haut">
            <div>
              <Logo />
              <p className="v-pied-texte">
                Plateforme multi-agent interne de Drwintech SaaS Solutions, Porto-Novo (Bénin).
              </p>
            </div>
            <nav aria-label="Pied de page" className="v-pied-nav">
              <div>
                <h2 className="v-pied-titre">Plateforme</h2>
                <ul>
                  <li><a href="#services">Services</a></li>
                  <li><a href="#agents">Agents</a></li>
                  <li><a href="#radar">Radar</a></li>
                </ul>
              </div>
              <div>
                <h2 className="v-pied-titre">Accès</h2>
                <ul>
                  <li><Link href="/connexion">Se connecter</Link></li>
                  <li><a href="#garde-fous">Garde-fous</a></li>
                </ul>
              </div>
            </nav>
          </div>
          <p className="v-pied-bas">
            © {new Date().getFullYear()} Drwintech SaaS Solutions · Plateforme interne, accès réservé.
          </p>
        </footer>
      </div>
    </div>
  );
}
