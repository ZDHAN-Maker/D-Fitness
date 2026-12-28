import { jsonError, jsonOk } from "@/lib/api/response";
import { assertSameOrigin, requireApiUser } from "@/lib/api/guard";
import { getAiConfig } from "@/lib/ai/config";
import { AiProviderError, geminiCheck } from "@/lib/ai/gemini";
import { hermesCheck } from "@/lib/ai/hermes";
import { getUsage } from "@/lib/ai/usage";

export const dynamic = "force-dynamic";

/** GET /api/ai/status — is AI set up, and how much of today's allowance is used. Never returns any secret. */
export async function GET() {
  try {
    await requireApiUser();
    const c = getAiConfig();
    const usage = await getUsage().catch(() => null);
    return jsonOk({
      configured: c.configured,
      missing: c.missing,
      provider: c.provider,
      textModel: c.textModel,
      visionModel: c.visionModel,
      limits: { daily: c.dailyLimit, vision: c.visionDailyLimit },
      usage,
    });
  } catch (err) {
    return jsonError(err);
  }
}

const GEMINI_HINT: Record<string, string> = {
  auth: "The provider rejected the key. Check that AI_API_KEY is copied exactly and enabled for Gemini.",
  quota: "The key works, but its quota is used up or rate-limited right now.",
  model: "The key works, but a configured model name was not found.",
  bad_request: "The provider rejected the request. Check AI_BASE_URL.",
  unavailable: "Could not reach the provider. Try again in a moment.",
};

const HERMES_HINT: Record<string, string> = {
  auth: "Hermes Gateway menolak API key. Periksa HERMES_API_KEY di environment server.",
  quota: "Hermes Gateway membatasi permintaan sementara (rate limit).",
  model: "Hermes Gateway online, tetapi model tidak ditemukan. Periksa HERMES_MODEL.",
  bad_request: "Permintaan ditolak Hermes Gateway. Periksa HERMES_API_URL.",
  unavailable: "Hermes Gateway tidak dapat dijangkau (pastikan Ollama, Hermes, dan tunnel aktif di PC).",
};

/** POST /api/ai/status — live health check of the active AI provider (Hermes or Gemini). Never echoes secrets. */
export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    await requireApiUser();
    const c = getAiConfig();
    if (!c.apiKey || (c.provider === "hermes" && !c.baseUrl)) {
      return jsonOk({ ok: false, kind: "not_configured", message: `Missing: ${c.missing.join(", ")}.` });
    }
    try {
      if (c.provider === "hermes") {
        const { latencyMs } = await hermesCheck({ apiKey: c.apiKey, baseUrl: c.baseUrl });
        return jsonOk({
          ok: true,
          kind: "ok",
          message: c.configured
            ? `Hermes Gateway online (${c.textModel}, ${latencyMs} ms).`
            : `Hermes Gateway online, tetapi AI masih nonaktif. Kurang: ${c.missing.join(", ")}.`,
        });
      }
      await geminiCheck({ apiKey: c.apiKey, baseUrl: c.baseUrl });
      return jsonOk({
        ok: true,
        kind: "ok",
        message: c.configured
          ? "The AI provider accepted the key."
          : `The key works, but AI is still off. Missing: ${c.missing.join(", ")}.`,
      });
    } catch (e) {
      const kind = e instanceof AiProviderError ? e.kind : "unavailable";
      const hints = c.provider === "hermes" ? HERMES_HINT : GEMINI_HINT;
      return jsonOk({ ok: false, kind, message: hints[kind] ?? hints.unavailable });
    }
  } catch (err) {
    return jsonError(err);
  }
}
