export type AiApiMode = "responses" | "chat-completions";

export interface AiProviderConfig {
  apiKey: string;
  baseURL?: string;
  model: string;
  mode: AiApiMode;
}

function normalizeBaseURL(value?: string): string | undefined {
  const trimmed = value?.trim().replace(/\/+$/, "");
  if (!trimmed) return undefined;
  return trimmed
    .replace(/\/chat\/completions$/i, "")
    .replace(/\/responses$/i, "");
}

export function resolveAiProviderConfig(): AiProviderConfig | null {
  const apiKey = process.env.AI_API_KEY?.trim() || process.env.OPENAI_API_KEY?.trim();
  if (!apiKey) return null;

  const baseURL = normalizeBaseURL(process.env.AI_BASE_URL)
    ?? normalizeBaseURL(process.env.OPENAI_BASE_URL);
  const configuredMode = process.env.AI_API_MODE?.trim();
  let mode: AiApiMode;

  if (configuredMode) {
    if (configuredMode !== "responses" && configuredMode !== "chat-completions") {
      throw new Error(
        `Invalid AI_API_MODE "${configuredMode}". Expected "responses" or "chat-completions".`,
      );
    }
    mode = configuredMode;
  } else {
    mode = baseURL ? "chat-completions" : "responses";
  }

  return {
    apiKey,
    ...(baseURL ? { baseURL } : {}),
    model: process.env.AI_VISION_MODEL?.trim() || process.env.OPENAI_VISION_MODEL?.trim() || "gpt-5.6-sol",
    mode,
  };
}
