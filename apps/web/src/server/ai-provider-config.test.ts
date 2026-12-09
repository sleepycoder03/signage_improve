// @vitest-environment node
import { afterEach, expect, test } from "vitest";
import { resolveAiProviderConfig } from "./ai-provider-config";

const originalEnv = { ...process.env };

function clearAiEnvironment() {
  for (const key of [
    "AI_API_KEY",
    "AI_BASE_URL",
    "AI_VISION_MODEL",
    "AI_API_MODE",
    "OPENAI_API_KEY",
    "OPENAI_BASE_URL",
    "OPENAI_VISION_MODEL",
  ]) delete process.env[key];
}

afterEach(() => {
  process.env = { ...originalEnv };
});

test("supports a third-party OpenAI-compatible key and base URL", () => {
  clearAiEnvironment();
  process.env.AI_API_KEY = "third-party-key";
  process.env.AI_BASE_URL = "https://provider.example/v1/chat/completions";
  process.env.AI_VISION_MODEL = "gpt-5.6-sol";

  expect(resolveAiProviderConfig()).toEqual({
    apiKey: "third-party-key",
    baseURL: "https://provider.example/v1",
    model: "gpt-5.6-sol",
    mode: "chat-completions",
  });
});

test("keeps the existing OpenAI environment names as compatible aliases", () => {
  clearAiEnvironment();
  process.env.OPENAI_API_KEY = "compatible-key";
  process.env.OPENAI_BASE_URL = "https://provider.example/v1/";
  process.env.OPENAI_VISION_MODEL = "vision-model";
  process.env.AI_API_MODE = "responses";

  expect(resolveAiProviderConfig()).toEqual({
    apiKey: "compatible-key",
    baseURL: "https://provider.example/v1",
    model: "vision-model",
    mode: "responses",
  });
});

test("returns null when no server-side API key is configured", () => {
  clearAiEnvironment();
  expect(resolveAiProviderConfig()).toBeNull();
});

test("falls back to a normalized OPENAI_BASE_URL when AI_BASE_URL is blank", () => {
  clearAiEnvironment();
  process.env.AI_API_KEY = "third-party-key";
  process.env.AI_BASE_URL = "   ";
  process.env.OPENAI_BASE_URL = "https://alias-provider.example/v1/chat/completions/";

  expect(resolveAiProviderConfig()).toEqual(expect.objectContaining({
    baseURL: "https://alias-provider.example/v1",
    mode: "chat-completions",
  }));
});

test("rejects an unsupported non-empty AI_API_MODE", () => {
  clearAiEnvironment();
  process.env.AI_API_KEY = "third-party-key";
  process.env.AI_API_MODE = "legacy-completions";

  expect(() => resolveAiProviderConfig()).toThrow(
    'Invalid AI_API_MODE "legacy-completions". Expected "responses" or "chat-completions".',
  );
});
