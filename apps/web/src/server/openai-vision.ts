import OpenAI from "openai";
import type { AiProviderConfig } from "./ai-provider-config";

export function createVisionClient(config: AiProviderConfig): OpenAI {
  // 视觉评估（尤其带推理的模型）可能需要 2 分钟以上，默认 180 秒，可用 AI_TIMEOUT_MS 覆盖。
  const timeoutMs = Number(process.env.AI_TIMEOUT_MS?.trim()) || 180_000;
  return new OpenAI({
    apiKey: config.apiKey,
    ...(config.baseURL ? { baseURL: config.baseURL } : {}),
    timeout: timeoutMs,
    maxRetries: 1,
  });
}

export function toImageDataUrl(bytes: Uint8Array, mimeType: string): string {
  return `data:${mimeType};base64,${Buffer.from(bytes).toString("base64")}`;
}

export function parseJsonResponse(content: string): unknown {
  const cleaned = content.trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();

  return JSON.parse(cleaned);
}
