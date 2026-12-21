import "server-only";
import Anthropic from "@anthropic-ai/sdk";

/**
 * Couche fournisseur : permet de générer les livrables via Anthropic (par
 * défaut) ou via OpenRouter (compatible OpenAI), sélectionné par la variable
 * d'environnement LLM_PROVIDER.
 *
 *   LLM_PROVIDER=anthropic   (défaut)  -> ANTHROPIC_API_KEY
 *   LLM_PROVIDER=openrouter            -> OPENROUTER_API_KEY [+ OPENROUTER_MODEL]
 */

export type Provider = "anthropic" | "openrouter";

export function currentProvider(): Provider {
  const p = (process.env.LLM_PROVIDER ?? "").trim().toLowerCase();
  if (p === "openrouter") return "openrouter";
  return "anthropic";
}

// Modèle par défaut côté OpenRouter (surchargeable via OPENROUTER_MODEL).
// Liste des identifiants : https://openrouter.ai/models
const DEFAULT_OPENROUTER_MODEL = "anthropic/claude-sonnet-4.5";

const MODELES_SECOURS_GRATUITS = [
  "nvidia/nemotron-3.5-super-vl:free",
  "nvidia/nemotron-3.5-lightning:free",
];
// Un modèle bloqué doit laisser du temps au suivant.
const DUREE_MAX_MODELE_MS = 150_000;
const DUREE_MIN_ESSAI_MS = 15_000;

export interface GenerateArgs {
  /** Modèle Anthropic à utiliser quand le fournisseur est "anthropic". */
  anthropicModel: string;
  system: string;
  userPrompt: string;
  maxTokens?: number;
  /** Instant (Date.now()) au-delà duquel plus aucun essai n'est lancé. */
  echeance: number;
}

export interface Generation {
  text: string;
  /** Modèle ayant réellement répondu. */
  modele: string;
}

export async function generateDeliverable({
  anthropicModel,
  system,
  userPrompt,
  maxTokens = 16000,
  echeance,
}: GenerateArgs): Promise<Generation> {
  const provider = currentProvider();

  if (provider === "openrouter") {
    return generateViaOpenRouter({ system, userPrompt, maxTokens, echeance });
  }
  const text = await generateViaAnthropic({ anthropicModel, system, userPrompt, maxTokens });
  return { text, modele: anthropicModel };
}

async function generateViaAnthropic({
  anthropicModel,
  system,
  userPrompt,
  maxTokens,
}: Required<Omit<GenerateArgs, "echeance">>): Promise<string> {
  if (!process.env.ANTHROPIC_API_KEY) {
    throw new Error(
      "ANTHROPIC_API_KEY manquante. Ajoute-la dans Indiana-front/.env.local, ou bascule sur OpenRouter avec LLM_PROVIDER=openrouter.",
    );
  }
  const client = new Anthropic();
  const response = await client.messages.create({
    model: anthropicModel,
    max_tokens: maxTokens,
    system,
    messages: [{ role: "user", content: userPrompt }],
  });

  return response.content
    .filter((b): b is Anthropic.TextBlock => b.type === "text")
    .map((b) => b.text)
    .join("")
    .trim();
}

/** Panne propre à un modèle : on peut essayer le suivant. */
class EchecModele extends Error {}

/** Message montrable à l'utilisateur, sans détail technique. */
export const MESSAGE_INDISPONIBLE =
  "Les modèles d'IA ne répondent pas pour le moment. Rien n'a été enregistré : réessayez dans quelques minutes.";

/**
 * Modèle principal puis secours, sans doublon.
 * OPENROUTER_MODELES_SECOURS : liste séparée par des virgules, « aucun » désactive.
 * Sans réglage, le secours ne sert que si le modèle principal est gratuit : un
 * modèle payant a pu être choisi pour sa confidentialité, on n'en change pas seul.
 */
export function modelesOpenRouter(): string[] {
  const principal = (process.env.OPENROUTER_MODEL ?? DEFAULT_OPENROUTER_MODEL).trim();
  const brut = (process.env.OPENROUTER_MODELES_SECOURS ?? "").trim();
  if (brut.toLowerCase() === "aucun") return [principal];
  const choisis = brut.split(",").map((m) => m.trim()).filter(Boolean);
  const secours = choisis.length ? choisis : principal.endsWith(":free") ? MODELES_SECOURS_GRATUITS : [];
  return [...new Set([principal, ...secours])];
}

async function generateViaOpenRouter({
  system,
  userPrompt,
  maxTokens,
  echeance,
}: {
  system: string;
  userPrompt: string;
  maxTokens: number;
  echeance: number;
}): Promise<Generation> {
  const key = process.env.OPENROUTER_API_KEY;
  if (!key) {
    throw new Error(
      "OPENROUTER_API_KEY manquante. Ajoute-la dans Indiana-front/.env.local (clé créée sur https://openrouter.ai/keys).",
    );
  }
  // Un solde OpenRouter faible plafonne les tokens finançables : on permet
  // d'abaisser la demande via OPENROUTER_MAX_TOKENS.
  const cap = Number.parseInt(process.env.OPENROUTER_MAX_TOKENS ?? "", 10);
  if (Number.isFinite(cap) && cap > 0) maxTokens = Math.min(maxTokens, cap);

  for (const model of modelesOpenRouter()) {
    const reste = echeance - Date.now();
    if (reste < DUREE_MIN_ESSAI_MS) break;
    try {
      const text = await appelOpenRouter({
        key, model, system, userPrompt, maxTokens, delai: Math.min(reste, DUREE_MAX_MODELE_MS),
      });
      return { text, modele: model };
    } catch (e) {
      if (!(e instanceof EchecModele)) throw e;
      // Détail technique au journal du serveur seulement.
      console.error(`[agents] ${model} en échec : ${e.message}`);
    }
  }
  throw new Error(MESSAGE_INDISPONIBLE);
}

async function appelOpenRouter({
  key, model, system, userPrompt, maxTokens, delai,
}: {
  key: string;
  model: string;
  system: string;
  userPrompt: string;
  maxTokens: number;
  delai: number;
}): Promise<string> {
  let status: number;
  let raw: string;
  try {
    const res = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
        // Recommandé par OpenRouter pour identifier l'application appelante.
        "HTTP-Referer": "http://localhost:3000",
        "X-Title": "Drwintech Multi-Agent Platform",
      },
      body: JSON.stringify({
        model,
        max_tokens: maxTokens,
        messages: [
          { role: "system", content: system },
          { role: "user", content: userPrompt },
        ],
      }),
      // Couvre aussi la lecture du corps : OpenRouter peut garder la connexion
      // ouverte sans jamais répondre.
      signal: AbortSignal.timeout(delai),
    });
    status = res.status;
    raw = await res.text();
  } catch (e) {
    // `fetch failed` masque la vraie raison : on remonte la cause sous-jacente.
    const cause = (e as { cause?: { code?: string; message?: string } })?.cause;
    throw new EchecModele(cause?.code ?? cause?.message ?? (e as Error)?.message ?? "inconnue");
  }

  // Clé refusée : tous les modèles échoueraient de la même façon.
  if (status === 401) {
    throw new Error("La clé OpenRouter est refusée. Vérifiez OPENROUTER_API_KEY sur le serveur.");
  }
  if (status !== 200) throw new EchecModele(`HTTP ${status} : ${raw.slice(0, 400)}`);

  let data: {
    choices?: { message?: { content?: string }; finish_reason?: string }[];
    error?: { message?: string };
  };
  try {
    data = JSON.parse(raw);
  } catch {
    throw new EchecModele(`réponse illisible : ${raw.slice(0, 300)}`);
  }
  if (data.error?.message) throw new EchecModele(data.error.message);

  const choix = data.choices?.[0];
  const text = choix?.message?.content?.trim();
  if (!text) throw new EchecModele("réponse vide");
  // Un livrable coupé en plein milieu ne doit pas être enregistré comme complet.
  if (choix?.finish_reason === "length") throw new EchecModele(`réponse coupée à ${maxTokens} tokens`);
  return text;
}
