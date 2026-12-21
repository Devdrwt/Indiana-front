/**
 * Garde-livrable du dashboard : mêmes règles bloquantes que
 * `.claude/hooks/garde-livrable.js`, qui ne s'exécute que dans Claude Code.
 * Fonctions pures, sans accès disque.
 */

/** Dossiers contrôlés (comme le hook) ; `framework` : règle 5 de CLAUDE.md. */
const SURVEILLES: Record<string, { framework: boolean }> = {
  briefs: { framework: true },
  content: { framework: true },
  "prompts-images": { framework: true },
  decks: { framework: true },
  analytics: { framework: true },
  "cahiers-charges": { framework: false },
  "appels-offres": { framework: false },
  institutionnel: { framework: false },
  hiring: { framework: false },
};

const BANS_GLOBAUX = [
  "révolutionnaire",
  "disruptif",
  "solution innovante",
  "dans un monde où",
  "à l'ère du numérique",
];

function normaliser(s: string): string {
  return s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/’/g, "'").toLowerCase();
}

function section(md: string, titre: RegExp): string {
  const debut = titre.exec(md);
  if (!debut) return "";
  const suite = md.slice(debut.index + debut[0].length);
  const fin = suite.search(/\n##\s/);
  return fin < 0 ? suite : suite.slice(0, fin);
}

/**
 * Termes entre guillemets, sauf ceux que la fiche recommande :
 * « préférer "plan tarifaire" à "rate plan" », « utiliser "boutique en ligne" ».
 */
function termesInterdits(texte: string): string[] {
  const termes: string[] = [];
  for (const m of texte.matchAll(/"([^"\n]{2,80})"|«\s*([^»]{2,80}?)\s*»/g)) {
    const avant = texte.slice(0, m.index);
    const apres = texte.slice(m.index + m[0].length);
    if (/(?:préférer|utiliser|dire|remplacer par)\s*:?\s*$/i.test(avant)) continue;
    if (/^\s+(?:à|plutôt que)\s+["«]/i.test(apres)) continue;
    termes.push((m[1] ?? m[2]).trim().replace(/(?:\.{3}|…)$/, "").trim());
  }
  return termes.filter((t) => t.length >= 2);
}

/** Présence du terme en mots entiers (« data » ne doit pas bloquer « database »). */
function contient(corps: string, terme: string): boolean {
  const motif = normaliser(terme).replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/\s+/g, "\\s+");
  // Pluriels admis : « disruptifs », « solutions innovantes » restent interdits.
  const pluriel = motif.split("\\s+").map((mot) => (/[a-z]$/.test(mot) ? `${mot}s?` : mot)).join("\\s+");
  return new RegExp(`(?<![\\p{L}\\p{N}])${pluriel}(?![\\p{L}\\p{N}])`, "u").test(corps);
}

/** Manquements bloquants d'un livrable, en langage clair ; liste vide = conforme. */
export function controler(args: {
  dossier: string;
  texte: string;
  framework: unknown;
  brand: string | null;
  historique: string | null;
}): string[] {
  const regles = SURVEILLES[args.dossier];
  if (!regles) return [];
  const manquements: string[] = [];
  if (regles.framework && !String(args.framework ?? "").trim()) {
    manquements.push("aucun framework nommé dans l'en-tête (champ « framework »)");
  }
  const corps = normaliser(args.texte);
  const vus = new Set<string>();
  const signaler = (termes: string[], raison: string) => {
    for (const t of termes) {
      const cle = normaliser(t);
      if (vus.has(cle) || !contient(corps, t)) continue;
      vus.add(cle);
      manquements.push(`« ${t} » : ${raison}`);
    }
  };
  signaler(termesInterdits(section(args.brand ?? "", /##\s*Interdictions[^\n]*\n/i)), "interdit par la marque du client");
  signaler(BANS_GLOBAUX, "interdit dans tous les livrables Drwintech");
  signaler(
    termesInterdits(section(args.historique ?? "", /##\s*[ÀA]\s*NE\s*PAS\s*refaire[^\n]*\n/i)).filter((t) => t.length >= 4),
    "accroche déjà utilisée pour ce client",
  );
  return manquements;
}
