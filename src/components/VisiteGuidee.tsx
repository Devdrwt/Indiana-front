"use client";

/**
 * Visite guidée interactive : met en lumière un élément (data-guide="…"),
 * assombrit le reste, et explique le parcours en 4 à 6 étapes.
 *
 * - démarre seule au premier passage sur une page, jamais deux fois (localStorage) ;
 * - relançable via relancerVisite() (bouton « Guide de cette page ») ;
 * - clavier : Tab reste dans la bulle, Échap ferme, flèches gauche/droite naviguent ;
 * - prefers-reduced-motion : pas de défilement animé ni de transition.
 */
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";

type Etape = { cible?: string; titre: string; texte: string };
type Visite = { id: string; etapes: Etape[] };

const VISITES: Record<string, Visite> = {
  "/tableau-de-bord": {
    id: "tableau",
    etapes: [
      {
        titre: "Bienvenue sur la plateforme",
        texte:
          "En une minute, voici où trouver l'essentiel. Vous pouvez passer cette visite et la relancer plus tard avec le bouton « Guide de cette page ».",
      },
      {
        cible: "navigation",
        titre: "Le menu",
        texte:
          "Vue d'ensemble, radar des appels d'offres, puis un accès direct à chaque agent : stratège, créateur, designer, analyste…",
      },
      {
        cible: "indicateurs",
        titre: "Les chiffres clés",
        texte: "Livrables produits, agents qui ont déjà travaillé, clients couverts.",
      },
      {
        cible: "agents",
        titre: "Production par agent",
        texte: "Chaque case ouvre la liste des livrables écrits par cet agent.",
      },
      {
        cible: "nouvelle-production",
        titre: "Lancer une production",
        texte:
          "Choisissez un agent, un client et un objectif : le livrable est rédigé puis affiché, en une à deux minutes.",
      },
      {
        cible: "compte",
        titre: "Votre compte",
        texte:
          "Chaque page a son guide. Pensez à vous déconnecter en fin de session, surtout sur un ordinateur partagé.",
      },
    ],
  },
  "/radar": {
    id: "radar",
    etapes: [
      {
        cible: "radar-indicateurs",
        titre: "Ce que le radar a trouvé",
        texte:
          "Chaque matin, le radar lit les appels d'offres publiés sur Umucyo (marchés publics du Rwanda) et sur Job in Rwanda (secteur privé), puis les classe selon leur rapport avec nos métiers.",
      },
      {
        cible: "radar-resume",
        titre: "Nos marchés en un coup d'œil",
        texte:
          "Le nombre de marchés dans nos métiers : ceux auxquels on peut répondre maintenant, et ceux annoncés pour l'année. Un clic ouvre la liste correspondante.",
      },
      {
        cible: "radar-onglets",
        titre: "Deux sources",
        texte:
          "« Appels d'offres ouverts » : on peut répondre maintenant. « Marchés à venir » : annoncés dans les plans de passation, à préparer en avance. C'est souvent là que se trouvent la plupart des opportunités.",
      },
      {
        cible: "radar-filtres",
        titre: "Affiner la liste",
        texte:
          "Pertinence minimale, mot-clé, entité ou référence. Les marchés réservés (gré à gré, sur invitation) sont masqués par défaut.",
      },
      {
        cible: "radar-carte",
        titre: "Une opportunité",
        texte:
          "Le badge indique la pertinence : cœur de métier, adjacent ou lien faible. La phrase dessous explique pourquoi. Date limite et mode de passation sont en bas de la fiche.",
      },
      {
        cible: "radar-preparer",
        titre: "Préparer la réponse",
        texte:
          "Ouvre l'agent Appel d'offres avec la fiche déjà remplie : il produit une grille de conformité et un premier jet de réponse.",
      },
      {
        cible: "radar-actualiser",
        titre: "Mettre à jour",
        texte:
          "La mise à jour automatique tourne chaque jour vers 6 h (heure de Cotonou). Ce bouton en lance une à la demande ; elle peut durer jusqu'à 40 minutes.",
      },
    ],
  },
  "/nouveau": {
    id: "nouveau",
    etapes: [
      {
        cible: "champ-agent",
        titre: "Choisir l'agent",
        texte:
          "Chaque agent a un métier : brief de campagne, posts, prompts visuels, analyse d'appel d'offres… « Document requis » signale qu'il faut lui fournir un texte.",
      },
      {
        cible: "champ-client",
        titre: "Le client",
        texte: "L'agent lit la fiche de marque du client avant d'écrire : ton, interdictions, historique des publications.",
      },
      {
        cible: "champ-contexte",
        titre: "L'objectif",
        texte: "Une ou deux phrases suffisent : à qui l'on s'adresse, et ce que l'on attend du livrable.",
      },
      {
        cible: "lancer",
        titre: "Lancer",
        texte: "Le livrable s'ouvre tout seul une fois rédigé. Il reste un brouillon tant que personne ne l'a validé.",
      },
    ],
  },
};

const EVENEMENT = "indiana:visite";
const cleVue = (id: string) => `indiana.visite.${id}.v1`;
const MARGE = 8; // espace autour de l'élément éclairé
const ECART = 14; // espace entre l'élément et la bulle

/** Relance la visite de la page courante (bouton de la barre latérale). */
export function relancerVisite() {
  window.dispatchEvent(new Event(EVENEMENT));
}

type Cadre = { top: number; left: number; width: number; height: number } | null;

const mouvementReduit = () =>
  typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export default function VisiteGuidee() {
  const pathname = usePathname();
  const visite = VISITES[pathname];

  const [etapes, setEtapes] = useState<Etape[]>([]);
  const [index, setIndex] = useState<number | null>(null);
  const [mesure, setMesure] = useState<{ pour: number; cadre: NonNullable<Cadre> } | null>(null);
  const [pageVisite, setPageVisite] = useState<string | null>(null);
  const [sortie, setSortie] = useState(false);

  const bulle = useRef<HTMLDivElement>(null);
  const titre = useRef<HTMLHeadingElement>(null);
  const focusAvant = useRef<HTMLElement | null>(null);

  const demarrer = useCallback(() => {
    if (!visite) return;
    // Cible présente ET affichée (le menu mobile replié masque la navigation).
    const presentes = visite.etapes.filter((e) => {
      if (!e.cible) return true;
      const el = document.querySelector(`[data-guide="${e.cible}"]`);
      return !!el && el.getClientRects().length > 0;
    });
    if (!presentes.length) return;
    focusAvant.current = document.activeElement as HTMLElement | null;
    setEtapes(presentes);
    setSortie(false);
    setPageVisite(pathname);
    setIndex(0);
  }, [visite, pathname]);

  const fermer = useCallback(() => {
    if (visite) {
      try {
        localStorage.setItem(cleVue(visite.id), new Date().toISOString());
      } catch {
        /* navigation privée : la visite pourra réapparaître, sans gravité */
      }
    }
    setSortie(true);
    window.setTimeout(
      () => {
        setIndex(null);
        setSortie(false);
        focusAvant.current?.focus?.();
      },
      mouvementReduit() ? 0 : 160,
    );
  }, [visite]);

  // Premier passage : démarrage automatique, une fois la page affichée.
  useEffect(() => {
    if (!visite) return;
    let vu = true;
    try {
      vu = localStorage.getItem(cleVue(visite.id)) !== null;
    } catch {
      /* stockage indisponible : on ne s'impose pas */
    }
    if (vu) return;
    const t = window.setTimeout(demarrer, 700);
    return () => window.clearTimeout(t);
  }, [visite, demarrer]);

  // Relance manuelle.
  useEffect(() => {
    const surRelance = () => demarrer();
    window.addEventListener(EVENEMENT, surRelance);
    return () => window.removeEventListener(EVENEMENT, surRelance);
  }, [demarrer]);

  // Changement de page : la visite en cours disparaît sans être marquée « vue ».
  const enCours = index !== null && pageVisite === pathname;
  const etape = enCours ? etapes[index] : undefined;
  const cadre: Cadre = mesure && mesure.pour === index ? mesure.cadre : null;

  // Mesure de l'élément éclairé, recalculée au défilement et au redimensionnement.
  useLayoutEffect(() => {
    if (!etape) return;
    const el = etape.cible ? document.querySelector<HTMLElement>(`[data-guide="${etape.cible}"]`) : null;
    if (!el || index === null) return;
    const pour = index;
    const r0 = el.getBoundingClientRect();
    if (r0.top < 0 || r0.bottom > window.innerHeight) {
      el.scrollIntoView({ block: "center", behavior: mouvementReduit() ? "auto" : "smooth" });
    }
    let raf = 0;
    const mesurer = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const r = el.getBoundingClientRect();
        setMesure({ pour, cadre: { top: r.top - MARGE, left: r.left - MARGE, width: r.width + 2 * MARGE, height: r.height + 2 * MARGE } });
      });
    };
    mesurer();
    window.addEventListener("resize", mesurer);
    window.addEventListener("scroll", mesurer, true);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", mesurer);
      window.removeEventListener("scroll", mesurer, true);
    };
  }, [etape, index]);

  // Le focus suit l'étape : le lecteur d'écran annonce le titre.
  useEffect(() => {
    if (etape) titre.current?.focus();
  }, [etape]);

  if (!etape || index === null) return null;

  const derniere = index === etapes.length - 1;
  const suivant = () => (derniere ? fermer() : setIndex(index + 1));
  const precedent = () => index > 0 && setIndex(index - 1);

  function auClavier(e: React.KeyboardEvent) {
    if (e.key === "Escape") {
      e.preventDefault();
      fermer();
    } else if (e.key === "ArrowRight" && !(e.target instanceof HTMLButtonElement)) {
      suivant();
    } else if (e.key === "ArrowLeft" && !(e.target instanceof HTMLButtonElement)) {
      precedent();
    } else if (e.key === "Tab" && bulle.current) {
      // Piège à focus : Tab et Maj+Tab tournent dans la bulle.
      const f = bulle.current.querySelectorAll<HTMLElement>("button:not([disabled])");
      if (!f.length) return;
      const premier = f[0];
      const dernier = f[f.length - 1];
      if (e.shiftKey && (document.activeElement === premier || document.activeElement === titre.current)) {
        e.preventDefault();
        dernier.focus();
      } else if (!e.shiftKey && document.activeElement === dernier) {
        e.preventDefault();
        premier.focus();
      }
    }
  }

  // Placement de la bulle : sous l'élément si la place le permet, sinon au-dessus,
  // sinon au centre. Sur petit écran : ancrée en bas.
  const vw = typeof window !== "undefined" ? window.innerWidth : 1280;
  const vh = typeof window !== "undefined" ? window.innerHeight : 800;
  const LARGEUR = Math.min(380, vw - 32);
  let position: React.CSSProperties;
  if (vw < 640) {
    position = { left: 16, right: 16, bottom: 16 };
  } else if (!cadre) {
    position = { left: "50%", top: "50%", transform: "translate(-50%, -50%)", width: LARGEUR };
  } else {
    const gauche = Math.min(Math.max(16, cadre.left), vw - LARGEUR - 16);
    const placeDessous = vh - (cadre.top + cadre.height);
    if (placeDessous > 260) position = { left: gauche, top: cadre.top + cadre.height + ECART, width: LARGEUR };
    else if (cadre.top > 260) position = { left: gauche, bottom: vh - cadre.top + ECART, width: LARGEUR };
    else if (cadre.left + cadre.width + LARGEUR + 32 < vw)
      position = { left: cadre.left + cadre.width + ECART, top: Math.max(16, Math.min(cadre.top, vh - 300)), width: LARGEUR };
    else position = { left: "50%", top: "50%", transform: "translate(-50%, -50%)", width: LARGEUR };
  }

  // Sans cible : un trou nul au centre, l'ombre portée assombrit tout l'écran.
  const trou = cadre ?? { top: vh / 2, left: vw / 2, width: 0, height: 0 };

  return (
    <div className={`visite ${sortie ? "visite-sortie" : ""}`} onKeyDown={auClavier}>
      {/* Bloque les clics sur la page pendant la visite. */}
      <div className="visite-voile" aria-hidden="true" />
      <div
        className="visite-trou"
        aria-hidden="true"
        data-sans-cible={cadre ? undefined : "1"}
        style={{ top: trou.top, left: trou.left, width: trou.width, height: trou.height }}
      />

      <div
        ref={bulle}
        key={index}
        role="dialog"
        aria-modal="true"
        aria-labelledby="visite-titre"
        aria-describedby="visite-texte"
        className="visite-bulle"
        style={position}
      >
        <p className="visite-progression">
          Étape {index + 1} sur {etapes.length}
        </p>
        <div className="visite-points" aria-hidden="true">
          {etapes.map((_, i) => (
            <span key={i} data-actif={i <= index ? "1" : undefined} />
          ))}
        </div>

        <h2 id="visite-titre" ref={titre} tabIndex={-1} className="visite-titre">
          {etape.titre}
        </h2>
        <p id="visite-texte" className="visite-texte">
          {etape.texte}
        </p>

        <div className="visite-actions">
          <button type="button" onClick={fermer} className="visite-btn visite-btn-discret">
            Passer la visite
          </button>
          <div className="flex gap-2">
            {index > 0 && (
              <button type="button" onClick={precedent} className="visite-btn">
                Précédent
              </button>
            )}
            <button type="button" onClick={suivant} className="visite-btn visite-btn-primaire">
              {derniere ? "Terminer" : "Suivant"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
