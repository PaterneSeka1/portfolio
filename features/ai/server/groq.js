/**
 * Minimal Groq client (OpenAI-compatible chat completions), server only.
 * The key never leaves the server and is never logged.
 *
 * Env: GROQ_API_KEY (required), GROQ_MODEL (optional, default below).
 *
 * Models with strict structured outputs (gpt-oss, qwen3…) get a JSON schema
 * enforced by constrained decoding; other models fall back to JSON mode and
 * the caller validates the result.
 */
const GROQ_URL = "https://api.groq.com/openai/v1/chat/completions";
export const DEFAULT_GROQ_MODEL = "openai/gpt-oss-120b";
const STRICT_SCHEMA_MODELS = /^(openai\/gpt-oss|qwen\/qwen3|meta-models\/muse)/;
const MAX_RETRY_WAIT_MS = 20_000;

export const isGroqConfigured = () => Boolean(process.env.GROQ_API_KEY?.trim());
export const DEFAULT_TRANSLATION_MODEL = "openai/gpt-oss-20b";
export const groqModel = () => process.env.GROQ_MODEL?.trim() || DEFAULT_GROQ_MODEL;
/** Translation runs on a lighter model, which also has its own per-minute quota on Groq. */
export const groqTranslationModel = () => process.env.GROQ_TRANSLATION_MODEL?.trim() || DEFAULT_TRANSLATION_MODEL;

export class GroqError extends Error {
  constructor(message, status = null) {
    super(message);
    this.name = "GroqError";
    this.status = status;
  }
}

const STATUS_MESSAGES = {
  400: "Requête refusée par Groq (modèle ou schéma incompatible).",
  401: "Clé Groq invalide (GROQ_API_KEY).",
  404: "Modèle Groq introuvable (GROQ_MODEL).",
  413: "Le dépôt est trop volumineux pour la limite Groq.",
  429: "Limite de requêtes Groq atteinte : réessayez dans une minute.",
};

/**
 * Sends one chat request and returns the parsed JSON object.
 * @param {{ system: string, user: string, model?: string, schema?: object, schemaName?: string, maxTokens?: number,
 *           timeoutMs?: number, fetchImpl?: typeof fetch, sleep?: (ms: number) => Promise<void> }} options
 */
export async function groqJson({
  system,
  user,
  model = groqModel(),
  schema = null,
  schemaName = "result",
  maxTokens = 4096,
  timeoutMs = 40_000,
  fetchImpl = globalThis.fetch,
  sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
}) {
  const key = process.env.GROQ_API_KEY?.trim();
  if (!key) throw new GroqError("GROQ_API_KEY n'est pas configurée.");
  const strict = Boolean(schema) && STRICT_SCHEMA_MODELS.test(model);

  let useStrict = strict;
  const body = {
    model,
    max_completion_tokens: maxTokens,
    messages: [
      { role: "system", content: system },
      { role: "user", content: user },
    ],
    response_format: strict ? { type: "json_schema", json_schema: { name: schemaName, strict: true, schema } } : { type: "json_object" },
  };
  // Reasoning models: a short reflection is enough for writing from given sources.
  if (model.startsWith("openai/gpt-oss")) body.reasoning_effort = "low";
  else body.temperature = 0.3;

  for (let attempt = 0; ; attempt += 1) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    let response;
    try {
      response = await fetchImpl(GROQ_URL, {
        method: "POST",
        headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
        body: JSON.stringify(body),
        signal: controller.signal,
      });
    } catch (error) {
      throw new GroqError(error?.name === "AbortError" ? "Groq n'a pas répondu à temps." : "Groq est injoignable.");
    } finally {
      clearTimeout(timer);
    }

    if (response.status === 429 && attempt < 2) {
      const waitMs = Number(response.headers.get("retry-after") ?? "0") * 1000;
      if (waitMs > 0 && waitMs <= MAX_RETRY_WAIT_MS) {
        await sleep(waitMs);
        continue;
      }
    }
    if (response.status === 400 && useStrict) {
      // The constrained output sometimes fails Groq's own validation: retry once in plain JSON mode
      // (the caller sanitizes and validates the result anyway).
      useStrict = false;
      body.response_format = { type: "json_object" };
      body.messages = [{ role: "system", content: `${system}\n\nRéponds avec un objet JSON respectant exactement ce schéma : ${JSON.stringify(schema)}` }, body.messages[1]];
      continue;
    }
    if (!response.ok) {
      const detail = await response.json().catch(() => null);
      const code = typeof detail?.error?.code === "string" ? ` [${detail.error.code}]` : "";
      throw new GroqError(`${STATUS_MESSAGES[response.status] ?? `Erreur Groq (${response.status}).`}${code}`, response.status);
    }

    const data = await response.json().catch(() => null);
    const content = data?.choices?.[0]?.message?.content;
    if (typeof content !== "string" || !content.trim()) throw new GroqError("Réponse Groq vide.");
    try {
      return JSON.parse(content);
    } catch {
      throw new GroqError("Réponse Groq illisible (JSON invalide).");
    }
  }
}
