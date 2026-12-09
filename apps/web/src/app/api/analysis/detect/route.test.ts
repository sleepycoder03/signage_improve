// @vitest-environment node
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { detectSignsWithOpenAI } from "@/server/openai-sign-detector";
import { POST } from "./route";

vi.mock("@/server/openai-sign-detector", () => ({
  detectSignsWithOpenAI: vi.fn(),
}));

const originalEnv = { ...process.env };
const aiEnvironmentKeys = [
  "AI_API_KEY",
  "AI_BASE_URL",
  "AI_VISION_MODEL",
  "AI_API_MODE",
  "OPENAI_API_KEY",
  "OPENAI_BASE_URL",
  "OPENAI_VISION_MODEL",
];

function clearAiEnvironment() {
  for (const key of aiEnvironmentKeys) delete process.env[key];
}

beforeEach(() => {
  vi.mocked(detectSignsWithOpenAI).mockReset();
  clearAiEnvironment();
});

afterEach(() => {
  process.env = { ...originalEnv };
});

test("returns setup guidance when the server API key is missing", async () => {
  const response = await POST(new Request("http://localhost/api/analysis/detect", { method: "POST" }));

  expect(response.status).toBe(503);
  await expect(response.json()).resolves.toEqual({
    error: "云端识别尚未配置，请设置 AI_API_KEY；第三方兼容服务同时设置 AI_BASE_URL。",
  });
  expect(detectSignsWithOpenAI).not.toHaveBeenCalled();
});

test("returns an explicit configuration error without invoking the model", async () => {
  process.env.AI_API_KEY = "third-party-test-key";
  process.env.AI_API_MODE = "legacy-completions";

  const response = await POST(new Request("http://localhost/api/analysis/detect", { method: "POST" }));

  expect(response.status).toBe(503);
  await expect(response.json()).resolves.toEqual({
    error: 'AI 服务配置错误：Invalid AI_API_MODE "legacy-completions". Expected "responses" or "chat-completions".',
  });
  expect(detectSignsWithOpenAI).not.toHaveBeenCalled();
});

test("accepts a third-party server API key and returns normalized cloud candidates", async () => {
  process.env.AI_API_KEY = "third-party-test-key";
  vi.mocked(detectSignsWithOpenAI).mockResolvedValue({
    summary: "检测到一个标识",
    candidates: [{
      id: "candidate-1",
      label: "安全出口",
      category: "fire-emergency",
      confidence: 0.95,
      description: "绿色安全出口标识",
      box: { left: 0.1, top: 0.2, width: 0.5, height: 0.4 },
      assessment: {
        accessibilityEnabled: true,
        standardEligibility: "likely",
        standardReason: "消防应急疏散标识通常需要检索适用标准核验。",
      },
    }],
  });
  const body = new FormData();
  body.set("image", new File(["image"], "exit.png", { type: "image/png" }));

  const response = await POST(new Request("http://localhost/api/analysis/detect", { method: "POST", body }));

  expect(response.status).toBe(200);
  await expect(response.json()).resolves.toEqual(expect.objectContaining({ summary: "检测到一个标识" }));
  expect(detectSignsWithOpenAI).toHaveBeenCalledWith(expect.objectContaining({ mimeType: "image/png" }));
});
