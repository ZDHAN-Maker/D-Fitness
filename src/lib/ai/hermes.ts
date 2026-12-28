/**
 * Hermes Agent Gateway REST client (OpenAI-compatible /v1/chat/completions + /health).
 * Mirrors the Hermes integration pattern used in finance-app, adapted for structured JSON fitness AI flows.
 *
 * SECURITY: the API key is only ever sent in the `Authorization: Bearer ...` header, never in URLs, logs,
 * error messages, or client responses.
 */

import { AiProviderError, redactSecrets, type GeminiContent, type GeminiResult } from "@/lib/ai/gemini";

export type HermesRequest = {
  apiKey: string;
  baseUrl: string;
  model: string;
  system?: string;
  contents: GeminiContent[];
  /** Optional JSON schema hint injected into system instructions so local models (e.g. qwen3.5) output valid JSON. */
  schema?: Record<string, unknown>;
  userId?: string;
  feature?: string;
  temperature?: number;
  maxOutputTokens?: number;
  timeoutMs?: number;
  fetchImpl?: typeof fetch;
};

type OpenAiContentPart =
  | { type: "text"; text: string }
  | { type: "image_url"; image_url: { url: string } };

type OpenAiMessage = {
  role: "system" | "user" | "assistant";
  content: string | OpenAiContentPart[];
};

/** Remove Bearer tokens and common key prefixes from strings before logging. */
export function redactHermesSecrets(s: string, apiKey?: string): string {
  let out = redactSecrets(s).replace(/Bearer\s+[A-Za-z0-9._-]{6,}/gi, "Bearer [redacted]");
  if (apiKey && apiKey.length >= 6) {
    out = out.split(apiKey).join("[redacted]");
  }
  return out;
}

/** Strips `<think>...</think>` reasoning tags (emitted by Qwen 3.5 / DeepSeek / reasoning models). */
export function stripThinkingTags(text: string): string {
  return text.replace(/<think>[\s\S]*?<\/think>/gi, "").trim();
}

export function buildHermesMessages(req: Pick<HermesRequest, "system" | "contents" | "schema">): OpenAiMessage[] {
  const messages: OpenAiMessage[] = [];

  const systemParts: string[] = [];
  if (req.system?.trim()) systemParts.push(req.system.trim());
  if (req.schema) {
    systemParts.push(
      [
        "CRITICAL OUTPUT FORMAT:",
        "Reply with ONLY a single valid JSON object matching this schema (no markdown fences, no commentary outside JSON):",
        JSON.stringify(req.schema),
      ].join("\n")
    );
  }
  if (systemParts.length > 0) {
    messages.push({ role: "system", content: systemParts.join("\n\n") });
  }

  for (const turn of req.contents) {
    const role: "user" | "assistant" = turn.role === "model" ? "assistant" : "user";
    const hasMedia = turn.parts.some((p) => "inline_data" in p);

    if (!hasMedia) {
      const text = turn.parts
        .map((p) => ("text" in p ? p.text : ""))
        .join("\n")
        .trim();
      if (text) messages.push({ role, content: text });
      continue;
    }

    const parts: OpenAiContentPart[] = [];
    for (const p of turn.parts) {
      if ("text" in p && p.text.trim()) {
        parts.push({ type: "text", text: p.text });
      } else if ("inline_data" in p) {
        parts.push({
          type: "image_url",
          image_url: { url: `data:${p.inline_data.mime_type};base64,${p.inline_data.data}` },
        });
      }
    }
    if (parts.length > 0) messages.push({ role, content: parts });
  }

  return messages;
}

function kindForHermesStatus(status: number): AiProviderError["kind"] {
  if (status === 401 || status === 403) return "auth";
  if (status === 429) return "quota";
  if (status === 404) return "model";
  if ([502, 503, 504, 522, 524, 530].includes(status) || status >= 500) return "unavailable";
  return "bad_request";
}

type RawHermesCompletion = {
  model?: string;
  choices?: Array<{
    message?: { content?: string | null };
    finish_reason?: string | null;
  }>;
  usage?: {
    prompt_tokens?: number;
    completion_tokens?: number;
  };
};

export function parseHermesCompletion(json: RawHermesCompletion): GeminiResult {
  const choice = json.choices?.[0];
  const rawContent = choice?.message?.content ?? "";
  const text = stripThinkingTags(rawContent);
  const finish = choice?.finish_reason ?? null;
  if (!text) {
    throw new AiProviderError("empty", "Hermes Agent returned an empty response.");
  }
  if (finish === "length") {
    throw new AiProviderError("truncated", "Hermes Agent response was cut off.");
  }
  return {
    text,
    inputTokens: json.usage?.prompt_tokens ?? 0,
    outputTokens: json.usage?.completion_tokens ?? 0,
    finishReason: finish,
  };
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export async function hermesGenerate(req: HermesRequest): Promise<GeminiResult> {
  const doFetch = req.fetchImpl ?? fetch;
  const baseUrl = req.baseUrl.replace(/\/+$/, "");
  const url = `${baseUrl}/v1/chat/completions`;
  const messages = buildHermesMessages(req);

  const safeUid = (req.userId ?? "anon").replace(/[^a-zA-Z0-9]/g, "").slice(0, 12) || "anon";
  const safeFeature = (req.feature ?? "coach").replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 24) || "coach";
  const sessionId = `fit-${safeUid}-${safeFeature}`;

  const body = JSON.stringify({
    model: req.model,
    messages,
    temperature: req.temperature ?? 0.4,
    max_tokens: req.maxOutputTokens ?? 4096,
    stream: false,
  });

  for (let attempt = 1; attempt <= 2; attempt++) {
    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), req.timeoutMs ?? 45_000);
    try {
      const res = await doFetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${req.apiKey}`,
          "X-Hermes-Session-Id": sessionId,
        },
        body,
        signal: ctl.signal,
        cache: "no-store",
      });

      if (!res.ok) {
        const kind = kindForHermesStatus(res.status);
        if (kind === "unavailable" && attempt === 1) {
          await sleep(700);
          continue;
        }
        let detail = "";
        try {
          const errJson = (await res.json()) as { error?: { message?: string } | string };
          const rawMsg = typeof errJson?.error === "string" ? errJson.error : errJson?.error?.message ?? "";
          detail = redactHermesSecrets(String(rawMsg), req.apiKey).slice(0, 200);
        } catch {
          /* non-JSON error body */
        }
        throw new AiProviderError(
          kind,
          `Hermes Gateway returned ${res.status}${detail ? `: ${detail}` : ""}`,
          res.status
        );
      }

      return parseHermesCompletion((await res.json()) as RawHermesCompletion);
    } catch (e) {
      if (e instanceof AiProviderError) throw e;
      const aborted = e instanceof Error && e.name === "AbortError";
      if (attempt === 1 && !aborted) {
        await sleep(700);
        continue;
      }
      throw new AiProviderError(
        "unavailable",
        aborted ? "Hermes Gateway timed out." : "Could not reach Hermes Gateway (PC/Ollama/tunnel may be offline)."
      );
    } finally {
      clearTimeout(timer);
    }
  }

  throw new AiProviderError("unavailable", "Hermes Gateway is unavailable.");
}

/** Checks whether Hermes Gateway (/health, with /v1/models fallback) is reachable and authenticated. */
export async function hermesCheck(p: {
  apiKey: string;
  baseUrl: string;
  fetchImpl?: typeof fetch;
}): Promise<{ latencyMs: number }> {
  const doFetch = p.fetchImpl ?? fetch;
  const baseUrl = p.baseUrl.replace(/\/+$/, "");
  const startedAt = Date.now();
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), 8_000);

  try {
    const res = await doFetch(`${baseUrl}/health`, {
      method: "GET",
      headers: { Authorization: `Bearer ${p.apiKey}` },
      signal: ctl.signal,
      cache: "no-store",
    });

    if (res.ok) {
      return { latencyMs: Date.now() - startedAt };
    }

    // Some OpenAI-compatible Hermes endpoints expose /v1/models instead of /health
    if (res.status === 404) {
      const modelsRes = await doFetch(`${baseUrl}/v1/models`, {
        method: "GET",
        headers: { Authorization: `Bearer ${p.apiKey}` },
        signal: ctl.signal,
        cache: "no-store",
      });
      if (modelsRes.ok) {
        return { latencyMs: Date.now() - startedAt };
      }
      throw new AiProviderError(kindForHermesStatus(modelsRes.status), `Hermes Gateway returned ${modelsRes.status}`, modelsRes.status);
    }

    throw new AiProviderError(kindForHermesStatus(res.status), `Hermes Gateway returned ${res.status}`, res.status);
  } catch (e) {
    if (e instanceof AiProviderError) throw e;
    throw new AiProviderError("unavailable", "Hermes Gateway tidak dapat dijangkau (pastikan Ollama, Hermes, dan tunnel aktif).");
  } finally {
    clearTimeout(timer);
  }
}
