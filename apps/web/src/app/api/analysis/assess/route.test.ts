// @vitest-environment node
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { assessSignAccessibilityWithOpenAI } from "@/server/openai-accessibility-assessor";
import { POST } from "./route";

vi.mock("@/server/openai-accessibility-assessor", () => ({
  assessSignAccessibilityWithOpenAI: vi.fn(),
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

const candidate = {
  id: "candidate-1",
  label: "安全出口",
  category: "fire-emergency",
  description: "绿色出口标识",
  box: { left: 0.1, top: 0.2, width: 0.4, height: 0.3 },
};

const assessmentResult = {
  candidateId: "candidate-1",
  overallScore: 82,
  grade: "良好" as const,
  summary: "整体清晰，但文字偏小。",
  strengths: ["图形含义明确"],
  issues: ["远距离文字不易识别"],
  limitations: ["无法从单张照片确定实际字号"],
  dimensions: [{
    key: "visual-contrast" as const,
    label: "视觉辨识与对比度",
    score: 22,
    maxScore: 25,
    evidence: "标识与墙面区分明显",
    recommendation: "保持当前高对比配色",
  }],
};

function clearAiEnvironment() {
  for (const key of aiEnvironmentKeys) delete process.env[key];
}

function validBody() {
  const body = new FormData();
  body.set("image", new File(["image"], "exit.png", { type: "image/png" }));
  body.set("candidate", JSON.stringify(candidate));
  return body;
}

beforeEach(() => {
  vi.mocked(assessSignAccessibilityWithOpenAI).mockReset();
  clearAiEnvironment();
});

afterEach(() => {
  process.env = { ...originalEnv };
});

test("returns setup guidance when the server API key is missing", async () => {
  const response = await POST(new Request("http://localhost/api/analysis/assess", { method: "POST" }));

  expect(response.status).toBe(503);
  await expect(response.json()).resolves.toEqual({
    error: "云端评分尚未配置，请设置 AI_API_KEY；第三方兼容服务同时设置 AI_BASE_URL。",
  });
  expect(assessSignAccessibilityWithOpenAI).not.toHaveBeenCalled();
});

test("returns an explicit provider configuration error", async () => {
  process.env.AI_API_KEY = "third-party-key";
  process.env.AI_API_MODE = "legacy-completions";

  const response = await POST(new Request("http://localhost/api/analysis/assess", { method: "POST" }));

  expect(response.status).toBe(503);
  await expect(response.json()).resolves.toEqual({
    error: 'AI 服务配置错误：Invalid AI_API_MODE "legacy-completions". Expected "responses" or "chat-completions".',
  });
  expect(assessSignAccessibilityWithOpenAI).not.toHaveBeenCalled();
});

test("rejects an unreadable form body", async () => {
  process.env.AI_API_KEY = "key";
  const response = await POST(new Request("http://localhost/api/analysis/assess", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: "{}",
  }));

  expect(response.status).toBe(400);
  await expect(response.json()).resolves.toEqual({ error: "无法读取上传内容。" });
});

test("rejects a missing image", async () => {
  process.env.AI_API_KEY = "key";
  const body = new FormData();
  body.set("candidate", JSON.stringify(candidate));

  const response = await POST(new Request("http://localhost/api/analysis/assess", { method: "POST", body }));

  expect(response.status).toBe(400);
  await expect(response.json()).resolves.toEqual({ error: "请选择一张现场照片。" });
});

test("rejects invalid candidate JSON", async () => {
  process.env.AI_API_KEY = "key";
  const body = new FormData();
  body.set("image", new File(["image"], "exit.png", { type: "image/png" }));
  body.set("candidate", "not-json");

  const response = await POST(new Request("http://localhost/api/analysis/assess", { method: "POST", body }));

  expect(response.status).toBe(400);
  await expect(response.json()).resolves.toEqual({ error: "候选标识信息无效，请重新选择后再评分。" });
  expect(assessSignAccessibilityWithOpenAI).not.toHaveBeenCalled();
});

test("rejects a candidate box outside the image", async () => {
  process.env.AI_API_KEY = "key";
  const body = validBody();
  body.set("candidate", JSON.stringify({
    ...candidate,
    box: { left: 0.9, top: 0.2, width: 0.4, height: 0.3 },
  }));

  const response = await POST(new Request("http://localhost/api/analysis/assess", { method: "POST", body }));

  expect(response.status).toBe(400);
  expect(assessSignAccessibilityWithOpenAI).not.toHaveBeenCalled();
});

test("returns the normalized accessibility assessment", async () => {
  process.env.AI_API_KEY = "third-party-key";
  vi.mocked(assessSignAccessibilityWithOpenAI).mockResolvedValue(assessmentResult);

  const response = await POST(new Request("http://localhost/api/analysis/assess", {
    method: "POST",
    body: validBody(),
  }));

  expect(response.status).toBe(200);
  await expect(response.json()).resolves.toEqual(expect.objectContaining({
    candidateId: "candidate-1",
    overallScore: 82,
  }));
  expect(assessSignAccessibilityWithOpenAI).toHaveBeenCalledWith({
    bytes: expect.any(Uint8Array),
    mimeType: "image/png",
    candidate,
  });
});

test("maps cloud assessment failures to a retryable response", async () => {
  process.env.AI_API_KEY = "key";
  vi.mocked(assessSignAccessibilityWithOpenAI).mockRejectedValue(new Error("provider failed"));
  vi.spyOn(console, "error").mockImplementation(() => undefined);

  const response = await POST(new Request("http://localhost/api/analysis/assess", {
    method: "POST",
    body: validBody(),
  }));

  expect(response.status).toBe(502);
  await expect(response.json()).resolves.toEqual({
    error: "云端适老化评分失败。请检查 API 配置、网络连接后重试。",
  });
});
