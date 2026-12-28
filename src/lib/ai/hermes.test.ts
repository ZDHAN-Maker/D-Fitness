import { describe, expect, it, vi } from "vitest";
import { AiProviderError, parseModelJson } from "./gemini";
import {
  buildHermesMessages,
  hermesCheck,
  hermesGenerate,
  parseHermesCompletion,
  redactHermesSecrets,
  stripThinkingTags,
} from "./hermes";

const KEY = "hermes-secret-key-123456";
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
const ok = (content: string) =>
  json({
    model: "fitness",
    choices: [{ message: { content }, finish_reason: "stop" }],
    usage: { prompt_tokens: 120, completion_tokens: 45 },
  });

describe("hermes client", () => {
  const base = {
    apiKey: KEY,
    baseUrl: "http://127.0.0.1:8642/p/fitness",
    model: "fitness",
    userId: "user-abc-123",
    feature: "coach",
    contents: [{ role: "user" as const, parts: [{ text: "halo coach" }] }],
  };

  it("sends Authorization Bearer and X-Hermes-Session-Id to /v1/chat/completions", async () => {
    const f = vi.fn().mockResolvedValue(ok('{"answer":"Halo!"}'));
    const res = await hermesGenerate({ ...base, schema: { type: "OBJECT" }, fetchImpl: f as unknown as typeof fetch });

    expect(res).toMatchObject({ text: '{"answer":"Halo!"}', inputTokens: 120, outputTokens: 45, finishReason: "stop" });
    const [url, init] = f.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("http://127.0.0.1:8642/p/fitness/v1/chat/completions");
    expect(url).not.toContain(KEY);
    const headers = init.headers as Record<string, string>;
    expect(headers.Authorization).toBe(`Bearer ${KEY}`);
    expect(headers["X-Hermes-Session-Id"]).toBe("fit-userabc123-coach");
    expect(String(init.body)).toContain("CRITICAL OUTPUT FORMAT");
  });

  it("strips <think> blocks emitted by Qwen 3.5 before parsing JSON", () => {
    const raw = '<think>Let me analyze this user profile...</think>\n```json\n{"answer":"Mantap"}\n```';
    expect(stripThinkingTags(raw)).toBe('```json\n{"answer":"Mantap"}\n```');
    expect(parseModelJson(raw)).toEqual({ answer: "Mantap" });
  });

  it("converts inline image data to OpenAI multimodal image_url format", () => {
    const msgs = buildHermesMessages({
      system: "Inspect meal",
      contents: [
        {
          role: "user",
          parts: [{ text: "Apa ini?" }, { inline_data: { mime_type: "image/jpeg", data: "BASE64DATA" } }],
        },
      ],
    });
    expect(msgs[0]).toEqual({ role: "system", content: "Inspect meal" });
    expect(msgs[1]).toEqual({
      role: "user",
      content: [
        { type: "text", text: "Apa ini?" },
        { type: "image_url", image_url: { url: "data:image/jpeg;base64,BASE64DATA" } },
      ],
    });
  });

  it("maps tunnel/offline 502/503/530 errors to unavailable and auth 401 to auth without leaking key", async () => {
    const f401 = vi.fn().mockResolvedValue(json({ error: { message: `Invalid key ${KEY}` } }, 401));
    const err401 = await hermesGenerate({ ...base, fetchImpl: f401 as unknown as typeof fetch }).catch((e) => e);
    expect(err401).toBeInstanceOf(AiProviderError);
    expect((err401 as AiProviderError).kind).toBe("auth");
    expect(String(err401)).not.toContain(KEY);
    expect(redactHermesSecrets(`Bearer ${KEY}`, KEY)).toBe("Bearer [redacted]");

    const f530 = vi.fn().mockResolvedValue(json({ error: "Tunnel offline" }, 530));
    await expect(hermesGenerate({ ...base, fetchImpl: f530 as unknown as typeof fetch })).rejects.toMatchObject({
      kind: "unavailable",
    });
  });

  it("health check hits /health first and falls back to /v1/models on 404", async () => {
    const fOk = vi.fn().mockResolvedValue(json({ status: "ok" }, 200));
    const r = await hermesCheck({ apiKey: KEY, baseUrl: "http://127.0.0.1:8642/p/fitness/", fetchImpl: fOk as unknown as typeof fetch });
    expect(r.latencyMs).toBeGreaterThanOrEqual(0);
    expect(fOk.mock.calls[0]?.[0]).toBe("http://127.0.0.1:8642/p/fitness/health");

    const fFallback = vi
      .fn()
      .mockResolvedValueOnce(json({}, 404))
      .mockResolvedValueOnce(json({ data: [] }, 200));
    await hermesCheck({ apiKey: KEY, baseUrl: "http://127.0.0.1:8642/p/fitness", fetchImpl: fFallback as unknown as typeof fetch });
    expect(fFallback.mock.calls[1]?.[0]).toBe("http://127.0.0.1:8642/p/fitness/v1/models");
  });

  it("rejects empty and truncated completions", () => {
    expect(() => parseHermesCompletion({ choices: [{ message: { content: "<think>only thoughts</think>" } }] })).toThrow(/empty/i);
    expect(() => parseHermesCompletion({ choices: [{ message: { content: '{"a":' }, finish_reason: "length" }] })).toThrow(/cut off/i);
  });
});
