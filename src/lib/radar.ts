import "server-only";
import fs from "fs";
import path from "path";

/**
 * Lecture des résultats du radar DAO produits par Indiana-back
 * (`python -m radar`), dans Projet-Indiana/appels-offres/radar/umucyo.json :
 * marchés publics (Umucyo) et avis du secteur privé (Job in Rwanda).
 */

const FICHIER = path.resolve(process.cwd(), "..", "appels-offres", "radar", "umucyo.json");

export interface Pertinence {
  score: number | null;
  domaine?: string;
  individuel?: boolean;
  raison?: string;
  modele?: string;
  grille?: number;
  erreur?: string;
}

export interface Opportunite {
  id: string;
  source: "umucyo-avis" | "umucyo-plan" | "jobinrwanda";
  reference: string;
  titre: string;
  type: string;
  type_libelle: string;
  methode: string;
  entite: string | null;
  url: string;
  mots_cles: string[];
  pertinence?: Pertinence;
  premiere_detection?: string;
  // avis
  statut?: string;
  date_publication?: string | null;
  date_limite?: string | null;
  lieu?: string | null; // avis privés
  // plans
  exercice?: string;
  financement?: string;
}

export interface RadarData {
  source: string;
  genere_le: string;
  modele: string | null;
  exercice: string;
  stats: Record<string, number>;
  avis: Opportunite[];
  plans: Opportunite[];
  /** Avis du secteur privé (absent des fichiers produits avant leur ajout). */
  prives: Opportunite[];
  /** Sources en panne lors de la dernière passe. */
  erreurs: Record<string, string>;
}

export function chargerRadar(): RadarData | null {
  try {
    const d = JSON.parse(fs.readFileSync(FICHIER, "utf-8")) as Partial<RadarData>;
    return { ...d, avis: d.avis ?? [], plans: d.plans ?? [], prives: d.prives ?? [], erreurs: d.erreurs ?? {} } as RadarData;
  } catch {
    return null;
  }
}

/** La source a-t-elle une date limite de dépôt (avis ouverts, publics ou privés) ? */
export function estAvis(o: Opportunite): boolean {
  return o.source !== "umucyo-plan";
}

/** Libellés en langage clair des niveaux de pertinence. */
export const NIVEAUX: Record<number, { libelle: string; detail: string; icone: string; couleur: string }> = {
  3: { libelle: "Cœur de métier", detail: "Nos activités, fourniture de matériel informatique comprise", icone: "★", couleur: "#f0a94b" },
  2: { libelle: "Adjacent", detail: "Réseau, télécoms, audiovisuel : en groupement ou sous-traitance", icone: "◆", couleur: "#22b8cf" },
  1: { libelle: "Lien faible", detail: "Lien lointain (électricité, électronique non informatique)", icone: "○", couleur: "#93a3c4" },
  0: { libelle: "Hors périmètre", detail: "Sans rapport avec nos activités", icone: "–", couleur: "#93a3c4" },
};

/** Méthodes de passation Umucyo -> accessibilité pour une société étrangère. */
export const ACCES: Record<string, { libelle: string; detail: string; accessible: boolean }> = {
  ICB: { libelle: "International ouvert", detail: "ICB — ouvert aux entreprises étrangères", accessible: true },
  NCB: { libelle: "National ouvert", detail: "NCB — en principe réservé aux entreprises installées au Rwanda", accessible: true },
  RFQ: { libelle: "Demande de cotation", detail: "RFQ — petit marché, sur consultation", accessible: true },
  IRT: { libelle: "International restreint", detail: "IRT — sur invitation uniquement", accessible: false },
  NRT: { libelle: "National restreint", detail: "NRT — sur invitation uniquement", accessible: false },
  SS: { libelle: "Gré à gré", detail: "SS — attribué directement, sans mise en concurrence", accessible: false },
  PRIVE: { libelle: "Secteur privé", detail: "Avis d'un acheteur privé ou d'une ONG, conditions dans l'annonce", accessible: true },
};

export function acces(methode: string) {
  return ACCES[methode] ?? { libelle: methode || "Non précisé", detail: "Méthode non reconnue", accessible: true };
}

export type Filtres = {
  vue: "avis" | "plans" | "prives";
  score: number;
  accessibles: boolean;
  individuels: boolean;
  q: string;
};

/** Filtres lus dans l'URL ; toute valeur invalide retombe sur le défaut. */
export function lireFiltres(sp: Record<string, string | string[] | undefined>): Filtres {
  const un = (k: string) => {
    const v = sp[k];
    return (Array.isArray(v) ? v[0] : v) ?? "";
  };
  const score = Number.parseInt(un("score"), 10);
  // Le formulaire envoie toujours « filtre=1 » : sans lui, on applique les défauts
  // (une case décochée n'est pas transmise par le navigateur).
  const soumis = un("filtre") === "1";
  return {
    vue: un("vue") === "plans" ? "plans" : un("vue") === "prives" ? "prives" : "avis",
    score: [0, 1, 2, 3].includes(score) ? score : 2,
    accessibles: soumis ? un("accessibles") === "1" : true,
    individuels: un("individuels") === "1",
    q: un("q").trim().slice(0, 100),
  };
}

export function filtrer(items: Opportunite[], f: Filtres): Opportunite[] {
  const q = f.q.toLowerCase();
  return items.filter((o) => {
    const p = o.pertinence;
    // Non noté (panne du modèle) : toujours montré, pour ne pas cacher un marché important.
    if (p?.score != null && p.score < f.score) return false;
    if (f.accessibles && !acces(o.methode).accessible) return false;
    if (!f.individuels && p?.individuel) return false;
    if (q && !`${o.titre} ${o.entite ?? ""} ${o.reference}`.toLowerCase().includes(q)) return false;
    return true;
  });
}

const FORMAT_DATE = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "long", year: "numeric" });

export function dateLisible(iso?: string | null): string {
  if (!iso) return "—";
  const d = new Date(iso.length === 10 ? `${iso}T00:00:00` : iso);
  return Number.isNaN(d.getTime()) ? iso : FORMAT_DATE.format(d);
}

/** Jours calendaires jusqu'à la date limite : 0 = aujourd'hui, négatif = passée. */
export function joursRestants(iso?: string | null, maintenant = new Date()): number | null {
  if (!iso) return null;
  const [a, m, j] = iso.slice(0, 10).split("-").map(Number);
  if (!a || !m || !j) return null;
  const fin = Date.UTC(a, m - 1, j);
  const auj = Date.UTC(maintenant.getFullYear(), maintenant.getMonth(), maintenant.getDate());
  return Math.round((fin - auj) / 86_400_000);
}

export function libelleEcheance(jours: number | null): string {
  if (jours == null) return "";
  if (jours < 0) return " (passée)";
  if (jours === 0) return " (aujourd'hui)";
  return jours === 1 ? " (demain)" : ` (dans ${jours} jours)`;
}

/** Document d'entrée transmis à l'agent « Appel d'offres ». */
export function documentPourAgent(o: Opportunite): string {
  const a = acces(o.methode);
  const p = o.pertinence;
  const prive = o.source === "jobinrwanda";
  const site = prive ? "Job in Rwanda" : "Umucyo";
  const lignes = [
    prive
      ? `Appel d'offres du secteur privé repéré par le radar sur Job in Rwanda`
      : `Appel d'offres repéré par le radar Umucyo (e-procurement public du Rwanda)`,
    ``,
    `Intitulé : ${o.titre}`,
    `Référence : ${o.reference}`,
    `Entité acheteuse : ${o.entite ?? "non précisée"}${o.lieu ? ` (${o.lieu})` : ""}`,
    `Type de marché : ${o.type_libelle}`,
    `Méthode de passation : ${a.detail}`,
    estAvis(o)
      ? `Date limite de dépôt : ${dateLisible(o.date_limite)}`
      : `Plan de passation, exercice ${o.exercice} (avis pas encore publié)`,
    p?.score != null ? `Pertinence estimée (${p.modele}) : ${p.score}/3 — ${p.raison ?? ""}` : "",
    `Source : ${o.url}`,
    ``,
    `Le dossier d'appel d'offres complet n'a pas été collecté par le radar.`,
    `Télécharger le DAO sur ${site} et le coller ci-dessous pour une analyse de conformité complète.`,
  ];
  // Garde les deux lignes vides de séparation, retire une pertinence absente.
  return lignes.filter((l, i) => l !== "" || i === 1 || i === 10).join("\n");
}
