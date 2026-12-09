// @vitest-environment node
import { beforeEach, expect, test, vi } from "vitest";

const openAiMocks = vi.hoisted(() => ({
  responsesParse: vi.fn(),
  chatCreate: vi.fn(),
  resolveConfig: vi.fn(),
  constructorOptions: [] as unknown[],
}));

vi.mock("openai", () => ({
  default: vi.fn(function MockOpenAI(this: Record<string, unknown>, options: unknown) {
    openAiMocks.constructorOptions.push(options);
    this.responses = { parse: openAiMocks.responsesParse };
    this.chat = { completions: { create: openAiMocks.chatCreate } };
  }),
}));

vi.mock("./ai-provider-config", () => ({
  resolveAiProviderConfig: openAiMocks.resolveConfig,
}));

import type { AssessmentCandidate } from "@/domain/accessibility-assessment";
import {
  assessSignAccessibilityWithOpenAI,
  assessmentChatJsonInstruction,
  buildAccessibilityAssessmentPrompt,
  parseCloudAccessibilityAssessmentText,
} from "./openai-accessibility-assessor";

const candidate: AssessmentCandidate = {
  id: "candidate-1",
  label: "北侧巷",
  category: "wayfinding",
  description: "带右向箭头的独立导向牌",
  box: { left: 0.12, top: 0.18, width: 0.5, height: 0.3 },
};

const cloudResult = {
  summary: "整体清晰，但文字偏小。",
  strengths: ["图形含义明确"],
  issues: ["远距离文字不易识别"],
  limitations: ["无法从单张照片确定实际字号"],
  dimensions: {
    visualContrast: { score: 22, evidence: "标识与墙面区分明显", recommendation: "保持当前高对比配色" },
    textReadability: { score: 18, evidence: "文字可见但相对偏小", recommendation: "增大主要文字" },
    semanticClarity: { score: 17, evidence: "箭头方向明确", recommendation: "补充目的地文字" },
    informationSimplicity: { score: 13, evidence: "信息层级较少", recommendation: "删除次要装饰" },
    environmentVisibility: { score: 12, evidence: "安装位置可见", recommendation: "减少附近背景干扰" },
  },
};

beforeEach(() => {
  openAiMocks.responsesParse.mockReset();
  openAiMocks.chatCreate.mockReset();
  openAiMocks.resolveConfig.mockReset();
  openAiMocks.constructorOptions.length = 0;
});

test("dispatches a Responses assessment with candidate context and the original image", async () => {
  openAiMocks.resolveConfig.mockReturnValue({
    apiKey: "responses-key",
    model: "responses-model",
    mode: "responses",
  });
  openAiMocks.responsesParse.mockResolvedValue({ output_parsed: cloudResult });
  const prompt = buildAccessibilityAssessmentPrompt(candidate);

  const result = await assessSignAccessibilityWithOpenAI({
    bytes: new Uint8Array([1, 2, 3]),
    mimeType: "image/png",
    candidate,
  });

  expect(openAiMocks.constructorOptions).toEqual([expect.objectContaining({
    apiKey: "responses-key",
    timeout: 180_000,
    maxRetries: 1,
  })]);
  expect(openAiMocks.responsesParse).toHaveBeenCalledWith(expect.objectContaining({
    model: "responses-model",
    input: [{
      role: "user",
      content: [
        { type: "input_text", text: prompt },
        { type: "input_image", image_url: "data:image/png;base64,AQID", detail: "high" },
      ],
    }],
    text: { format: expect.anything() },
  }));
  expect(result.overallScore).toBe(82);
  expect(result.grade).toBe("良好");
});

test("dispatches a Chat Completions assessment through a compatible provider", async () => {
  openAiMocks.resolveConfig.mockReturnValue({
    apiKey: "chat-key",
    baseURL: "https://provider.example/v1",
    model: "chat-model",
    mode: "chat-completions",
  });
  openAiMocks.chatCreate.mockResolvedValue({
    choices: [{ message: { content: JSON.stringify(cloudResult) } }],
  });
  const prompt = buildAccessibilityAssessmentPrompt(candidate);

  const result = await assessSignAccessibilityWithOpenAI({
    bytes: new Uint8Array([1, 2, 3]),
    mimeType: "image/jpeg",
    candidate,
  });

  expect(openAiMocks.constructorOptions).toEqual([
    expect.objectContaining({ apiKey: "chat-key", baseURL: "https://provider.example/v1" }),
  ]);
  expect(openAiMocks.chatCreate).toHaveBeenCalledWith({
    model: "chat-model",
    messages: [{
      role: "user",
      content: [
        { type: "text", text: `${prompt}${assessmentChatJsonInstruction}` },
        { type: "image_url", image_url: { url: "data:image/jpeg;base64,AQID", detail: "high" } },
      ],
    }],
  });
  expect(result.candidateId).toBe("candidate-1");
  expect(result.overallScore).toBe(82);
});

test("includes the selected candidate and fixed rubric in the prompt", () => {
  const prompt = buildAccessibilityAssessmentPrompt(candidate);

  expect(prompt).toContain("北侧巷");
  expect(prompt).toContain('"left":0.12');
  expect(prompt).toContain("视觉辨识与对比度 25 分");
  expect(prompt).toContain("不得编造实际尺寸、观看距离、色差值");
});

test("parses fenced JSON returned by compatible providers", () => {
  const result = parseCloudAccessibilityAssessmentText(
    `\`\`\`json\n${JSON.stringify(cloudResult)}\n\`\`\``,
    candidate.id,
  );

  expect(result.overallScore).toBe(82);
});

test("rejects an empty Responses structured result", async () => {
  openAiMocks.resolveConfig.mockReturnValue({ apiKey: "key", model: "model", mode: "responses" });
  openAiMocks.responsesParse.mockResolvedValue({ output_parsed: null });

  await expect(assessSignAccessibilityWithOpenAI({
    bytes: new Uint8Array([1]),
    mimeType: "image/png",
    candidate,
  })).rejects.toThrow("The vision model returned no structured accessibility assessment.");
});

test("rejects an empty compatible-provider response", async () => {
  openAiMocks.resolveConfig.mockReturnValue({ apiKey: "key", model: "model", mode: "chat-completions" });
  openAiMocks.chatCreate.mockResolvedValue({ choices: [] });

  await expect(assessSignAccessibilityWithOpenAI({
    bytes: new Uint8Array([1]),
    mimeType: "image/png",
    candidate,
  })).rejects.toThrow("The compatible vision provider returned no accessibility assessment text.");
});

test("rejects malformed JSON from compatible providers", () => {
  expect(() => parseCloudAccessibilityAssessmentText("not-json", candidate.id)).toThrow();
});
