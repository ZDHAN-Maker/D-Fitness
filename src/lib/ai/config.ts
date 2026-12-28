import "server-only";
import { getServerEnv, getServiceRoleKey } from "@/lib/env.server";

export const DEFAULT_GEMINI_MODEL = "gemini-3.8-flash";
export const DEFAULT_GEMINI_BASE_URL = "https://generativelanguage.googleapis.com/v1beta";
export const DEFAULT_HERMES_MODEL = "fitness";
export const DEFAULT_HERMES_TIMEOUT_MS = 45_000;

/** @deprecated kept for compatibility */
export const DEFAULT_MODEL = DEFAULT_GEMINI_MODEL;
/** @deprecated kept for compatibility */
export const DEFAULT_BASE_URL = DEFAULT_GEMINI_BASE_URL;

export type AiProvider = "hermes" | "gemini";

export type AiConfig = {
  configured: boolean;
  /** Names of the environment variables that still need to be set (never their values). */
  missing: string[];
  apiKey: string | null;
  provider: AiProvider;
  textModel: string;
  visionModel: string;
  baseUrl: string;
  timeoutMs: number;
  dailyLimit: number;
  visionDailyLimit: number;
};

/**
 * AI is "configured" only when the active provider credentials AND the service-role key exist.
 *
 * Provider selection:
 * - Uses `"hermes"` when `AI_PROVIDER=hermes`, OR when `HERMES_API_URL` is configured (unless `AI_PROVIDER=gemini`).
 * - Otherwise uses `"gemini"` for backward compatibility.
 */
export function getAiConfig(): AiConfig {
  const env = getServerEnv();
  const explicitProvider = env.AI_PROVIDER?.trim().toLowerCase();
  const missing: string[] = [];

  const isHermes =
    explicitProvider === "hermes" ||
    (!explicitProvider && Boolean(env.HERMES_API_URL || env.HERMES_API_KEY));

  if (explicitProvider && explicitProvider !== "hermes" && explicitProvider !== "gemini") {
    missing.push('AI_PROVIDER (supported: "hermes" or "gemini")');
  }

  if (isHermes) {
    const baseUrl = (env.HERMES_API_URL || env.AI_BASE_URL || "").trim().replace(/\/+$/, "");
    const apiKey = (env.HERMES_API_KEY || env.AI_API_KEY || "").trim() || null;
    if (!baseUrl) missing.push("HERMES_API_URL");
    if (!apiKey) missing.push("HERMES_API_KEY");
    if (!getServiceRoleKey()) missing.push("SUPABASE_SECRET_KEY");

    const textModel = (env.HERMES_MODEL || env.AI_MODEL_TEXT || DEFAULT_HERMES_MODEL).trim() || DEFAULT_HERMES_MODEL;
    const visionModel = (env.HERMES_VISION_MODEL || env.AI_MODEL_VISION || textModel).trim() || textModel;

    return {
      configured: missing.length === 0,
      missing,
      apiKey,
      provider: "hermes",
      textModel,
      visionModel,
      baseUrl,
      timeoutMs: env.HERMES_TIMEOUT_MS ?? DEFAULT_HERMES_TIMEOUT_MS,
      dailyLimit: env.AI_DAILY_LIMIT ?? 40,
      visionDailyLimit: env.AI_DAILY_VISION_LIMIT ?? 10,
    };
  }

  if (!env.AI_API_KEY) missing.push("AI_API_KEY");
  if (!getServiceRoleKey()) missing.push("SUPABASE_SECRET_KEY");
  const textModel = env.AI_MODEL_TEXT || DEFAULT_GEMINI_MODEL;

  return {
    configured: missing.length === 0,
    missing,
    apiKey: env.AI_API_KEY ?? null,
    provider: "gemini",
    textModel,
    visionModel: env.AI_MODEL_VISION || textModel,
    baseUrl: env.AI_BASE_URL || DEFAULT_GEMINI_BASE_URL,
    timeoutMs: 45_000,
    dailyLimit: env.AI_DAILY_LIMIT ?? 40,
    visionDailyLimit: env.AI_DAILY_VISION_LIMIT ?? 10,
  };
}

/** Same as getAiConfig(), but a malformed AI_* / HERMES_* variable shows up as "not configured" instead of crashing. */
export function tryGetAiConfig(): AiConfig {
  try {
    return getAiConfig();
  } catch {
    return {
      configured: false,
      missing: ["a valid HERMES_* or AI_* environment variable (check HERMES_API_URL / AI_BASE_URL)"],
      apiKey: null,
      provider: "hermes",
      textModel: DEFAULT_HERMES_MODEL,
      visionModel: DEFAULT_HERMES_MODEL,
      baseUrl: "",
      timeoutMs: DEFAULT_HERMES_TIMEOUT_MS,
      dailyLimit: 40,
      visionDailyLimit: 10,
    };
  }
}
