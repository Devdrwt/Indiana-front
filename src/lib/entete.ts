import matter from "gray-matter";

function moteurInterdit(): never {
  throw new Error("En-tête JavaScript refusé.");
}

/**
 * Sépare l'en-tête YAML du corps d'un livrable ou d'un agent.
 *
 * SEC-005 : gray-matter EXÉCUTE par défaut un en-tête `---js`. Les livrables
 * sont écrits par un modèle qui lit des documents externes (DAO, e-mails) : un
 * document piégé pourrait faire exécuter du code. Toujours passer par ici.
 *
 * Un en-tête illisible donne `data: {}`, pour qu'un seul fichier abîmé ne
 * bloque pas la liste des livrables. (Passer des options désactive aussi le
 * cache de gray-matter, qui masque les erreurs à la deuxième lecture.)
 */
export function lireEntete(texte: string): { data: Record<string, unknown>; content: string } {
  try {
    const { data, content } = matter(texte, {
      engines: { javascript: moteurInterdit, js: moteurInterdit },
    });
    return { data: data && typeof data === "object" ? data : {}, content };
  } catch {
    return { data: {}, content: texte.replace(/^---[^\n]*\n[\s\S]*?\n---[^\n]*(?:\n|$)/, "") };
  }
}

export function ecrireEntete(corps: string, data: Record<string, unknown>): string {
  return matter.stringify(`\n${corps}\n`, data);
}
