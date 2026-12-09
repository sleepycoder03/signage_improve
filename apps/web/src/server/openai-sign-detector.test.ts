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

import {
  chatJsonInstruction,
  detectSignsWithOpenAI,
  detectionPrompt,
  parseCloudDetectionText,
} from "./openai-sign-detector";

const wayfindingPayload = {
  summary: "检测到北侧巷导向牌",
  candidates: [{
    label: "北侧巷",
    category: "wayfinding",
    confidence: 0.88,
    description: "带右向箭头的独立导向牌",
    standardEligibility: "unknown",
    standardReason: "普通导向牌可能适用导向标识设计要求，建议按项目场景检索。",
    box: { left: 120, top: 180, right: 620, bottom: 480 },
  }],
};

beforeEach(() => {
  openAiMocks.responsesParse.mockReset();
  openAiMocks.chatCreate.mockReset();
  openAiMocks.resolveConfig.mockReset();
  openAiMocks.constructorOptions.length = 0;
});

test("dispatches Responses requests with the prompt and image data URL", async () => {
  openAiMocks.resolveConfig.mockReturnValue({
    apiKey: "responses-key",
    model: "responses-model",
    mode: "responses",
  });
  openAiMocks.responsesParse.mockResolvedValue({ output_parsed: wayfindingPayload });

  const result = await detectSignsWithOpenAI({
    bytes: new Uint8Array([1, 2, 3]),
    mimeType: "image/png",
  });

  expect(openAiMocks.constructorOptions).toEqual([expect.objectContaining({ apiKey: "responses-key" })]);
  expect(openAiMocks.responsesParse).toHaveBeenCalledWith(expect.objectContaining({
    model: "responses-model",
    input: [{
      role: "user",
      content: [
        { type: "input_text", text: detectionPrompt },
        { type: "input_image", image_url: "data:image/png;base64,AQID", detail: "high" },
      ],
    }],
    text: { format: expect.anything() },
  }));
  expect(openAiMocks.chatCreate).not.toHaveBeenCalled();
  expect(result.candidates[0]).toEqual(expect.objectContaining({
    label: "北侧巷",
    category: "wayfinding",
    box: { left: 0.12, top: 0.18, width: 0.5, height: 0.3 },
  }));
});

test("dispatches Chat Completions requests and normalizes free-text categories", async () => {
  openAiMocks.resolveConfig.mockReturnValue({
    apiKey: "chat-key",
    baseURL: "https://provider.example/v1",
    model: "chat-model",
    mode: "chat-completions",
  });
  openAiMocks.chatCreate.mockResolvedValue({
    choices: [{
      message: {
        content: JSON.stringify({
          ...wayfindingPayload,
          candidates: [{ ...wayfindingPayload.candidates[0], category: "导向标识" }],
        }),
      },
    }],
  });

  const result = await detectSignsWithOpenAI({
    bytes: new Uint8Array([1, 2, 3]),
    mimeType: "image/jpeg",
  });

  expect(openAiMocks.constructorOptions).toEqual([
    expect.objectContaining({ apiKey: "chat-key", baseURL: "https://provider.example/v1" }),
  ]);
  expect(openAiMocks.chatCreate).toHaveBeenCalledWith({
    model: "chat-model",
    messages: [{
      role: "user",
      content: [
        { type: "text", text: `${detectionPrompt}${chatJsonInstruction}` },
        {
          type: "image_url",
          image_url: { url: "data:image/jpeg;base64,AQID", detail: "high" },
        },
      ],
    }],
  });
  expect(openAiMocks.responsesParse).not.toHaveBeenCalled();
  expect(result.candidates[0]).toEqual(expect.objectContaining({
    label: "北侧巷",
    category: "wayfinding",
    assessment: expect.objectContaining({ standardEligibility: "unknown" }),
  }));
});

test("rejects an empty Responses structured result", async () => {
  openAiMocks.resolveConfig.mockReturnValue({
    apiKey: "responses-key",
    model: "responses-model",
    mode: "responses",
  });
  openAiMocks.responsesParse.mockResolvedValue({ output_parsed: null });

  await expect(detectSignsWithOpenAI({
    bytes: new Uint8Array([1]),
    mimeType: "image/png",
  })).rejects.toThrow("The vision model returned no structured detection result.");
});

test("rejects an empty Chat Completions response", async () => {
  openAiMocks.resolveConfig.mockReturnValue({
    apiKey: "chat-key",
    model: "chat-model",
    mode: "chat-completions",
  });
  openAiMocks.chatCreate.mockResolvedValue({ choices: [] });

  await expect(detectSignsWithOpenAI({
    bytes: new Uint8Array([1]),
    mimeType: "image/png",
  })).rejects.toThrow("The compatible vision provider returned no text result.");
});

test("rejects invalid JSON from Chat Completions", async () => {
  openAiMocks.resolveConfig.mockReturnValue({
    apiKey: "chat-key",
    model: "chat-model",
    mode: "chat-completions",
  });
  openAiMocks.chatCreate.mockResolvedValue({
    choices: [{ message: { content: "not valid JSON" } }],
  });

  await expect(detectSignsWithOpenAI({
    bytes: new Uint8Array([1]),
    mimeType: "image/png",
  })).rejects.toThrow(SyntaxError);
});

test("parses an ordinary wayfinding sign returned by a chat completions provider", () => {
  const standardReason = "普通导向牌可能适用导向标识设计要求，建议按项目场景检索。";
  const result = parseCloudDetectionText(`\n\`\`\`json\n{
    "summary": "检测到北侧巷导向牌",
    "candidates": [{
      "label": "北侧巷",
      "category": "wayfinding",
      "confidence": 0.88,
      "description": "带右向箭头的独立导向牌",
      "standardEligibility": "unknown",
      "standardReason": "${standardReason}",
      "box": { "left": 120, "top": 180, "right": 620, "bottom": 480 }
    }]
  }\n\`\`\`\n`);

  expect(result.candidates[0]).toEqual(expect.objectContaining({
    label: "北侧巷",
    category: "wayfinding",
    box: { left: 0.12, top: 0.18, width: 0.5, height: 0.3 },
    assessment: {
      accessibilityEnabled: true,
      standardEligibility: "unknown",
      standardReason,
    },
  }));
});

test("parses a safety exit candidate using the all-sign schema", () => {
  const result = parseCloudDetectionText(`{
    "summary": "检测到安全出口",
    "candidates": [{
      "label": "安全出口",
      "category": "fire-emergency",
      "confidence": 0.91,
      "description": "绿色出口牌",
      "standardEligibility": "likely",
      "standardReason": "消防应急疏散标识通常需要检索适用标准核验。",
      "box": { "left": 100, "top": 200, "right": 600, "bottom": 700 }
    }]
  }`);

  expect(result.candidates[0]).toEqual(expect.objectContaining({
    label: "安全出口",
    category: "fire-emergency",
    box: { left: 0.1, top: 0.2, width: 0.5, height: 0.5 },
    assessment: expect.objectContaining({
      standardEligibility: "likely",
      standardReason: "消防应急疏散标识通常需要检索适用标准核验。",
    }),
  }));
});

test("prompts the model to detect every supported meaningful sign category", () => {
  expect(detectionPrompt).toContain("独立载体");
  expect(detectionPrompt).toContain("普通导向牌、门牌、楼层牌、卫生间牌不得因非安全标识被排除");
  expect(detectionPrompt).toContain("大面积广告");
  expect(detectionPrompt).toContain("纯品牌 Logo");
  expect(detectionPrompt).toContain("没有独立载体的普通环境文字");
  expect(detectionPrompt).toContain("装饰文字或图案");

  for (const category of [
    "safety-warning",
    "fire-emergency",
    "traffic-control",
    "wayfinding",
    "room-identification",
    "public-facility",
    "information-notice",
    "commercial-service",
    "other-sign",
  ]) {
    expect(detectionPrompt).toContain(category);
  }

  expect(detectionPrompt).toContain("standardEligibility");
  expect(detectionPrompt).toContain("likely、unlikely、unknown");
  expect(detectionPrompt).toContain("只有 safety-warning 和 fire-emergency");
  expect(detectionPrompt).toContain("其他类别必须使用 unlikely");
  expect(detectionPrompt).toContain("不得编造标准编号");
});

test("requires assessment fields in strict chat completions JSON", () => {
  expect(chatJsonInstruction).toContain('"standardEligibility":"unknown"');
  expect(chatJsonInstruction).toContain('"standardReason":"检索建议理由"');
  expect(chatJsonInstruction).toContain('"left":0');
  expect(chatJsonInstruction).toContain("最多返回 8 个候选");
});
