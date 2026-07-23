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

export interface GenerateArgs {
  /** Modèle Anthropic à utiliser quand le fournisseur est "anthropic". */
  anthropicModel: string;
  system: string;
  userPrompt: string;
  maxTokens?: number;
}

export async function generateDeliverable({
  anthropicModel,
  system,
  userPrompt,
  maxTokens = 16000,
}: GenerateArgs): Promise<string> {
  const provider = currentProvider();

  if (provider === "openrouter") {
    return generateViaOpenRouter({ system, userPrompt, maxTokens });
  }
  return generateViaAnthropic({ anthropicModel, system, userPrompt, maxTokens });
}

async function generateViaAnthropic({
  anthropicModel,
  system,
  userPrompt,
  maxTokens,
}: Required<Omit<GenerateArgs, "maxTokens">> & { maxTokens: number }): Promise<string> {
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

async function generateViaOpenRouter({
  system,
  userPrompt,
  maxTokens,
}: {
  system: string;
  userPrompt: string;
  maxTokens: number;
}): Promise<string> {
  const key = process.env.OPENROUTER_API_KEY;
  if (!key) {
    throw new Error(
      "OPENROUTER_API_KEY manquante. Ajoute-la dans Indiana-front/.env.local (clé créée sur https://openrouter.ai/keys).",
    );
  }
  const model = (process.env.OPENROUTER_MODEL ?? DEFAULT_OPENROUTER_MODEL).trim();
  // Un solde OpenRouter faible plafonne les tokens finançables : on permet
  // d'abaisser la demande via OPENROUTER_MAX_TOKENS.
  const cap = Number.parseInt(process.env.OPENROUTER_MAX_TOKENS ?? "", 10);
  if (Number.isFinite(cap) && cap > 0) maxTokens = Math.min(maxTokens, cap);

  let res: Response;
  try {
    res = await fetch("https://openrouter.ai/api/v1/chat/completions", {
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
      // Génération longue : on laisse largement le temps de répondre.
      signal: AbortSignal.timeout(300_000),
    });
  } catch (e) {
    // `fetch failed` masque la vraie raison : on remonte la cause sous-jacente.
    const cause = (e as { cause?: { code?: string; message?: string } })?.cause;
    const detail = cause?.code ?? cause?.message ?? (e as Error)?.message ?? "inconnue";
    throw new Error(`Appel OpenRouter impossible (${detail}).`);
  }

  const raw = await res.text();
  if (!res.ok) {
    throw new Error(`OpenRouter (${res.status}) : ${raw.slice(0, 400)}`);
  }

  let data: {
    choices?: { message?: { content?: string } }[];
    error?: { message?: string };
  };
  try {
    data = JSON.parse(raw);
  } catch {
    throw new Error(`Réponse OpenRouter illisible : ${raw.slice(0, 300)}`);
  }

  if (data.error?.message) {
    throw new Error(`OpenRouter : ${data.error.message}`);
  }

  const text = data.choices?.[0]?.message?.content?.trim();
  if (!text) {
    throw new Error(
      `OpenRouter a renvoyé une réponse vide (modèle « ${model} »). Vérifie l'identifiant du modèle sur https://openrouter.ai/models.`,
    );
  }
  return text;
}
