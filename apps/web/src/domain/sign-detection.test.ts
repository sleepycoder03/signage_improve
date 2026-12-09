import { normalizeSignCategory } from "./sign-categories";
import { cloudStructuredDetectionSchema, normalizeDetectionResult } from "./sign-detection";

test.each([
  ["交通安全标识", "traffic-control"],
  ["信息提示牌", "information-notice"],
  ["警示标识", "safety-warning"],
] as const)("normalizes overlapping category %s to %s", (category, expected) => {
  expect(normalizeSignCategory(category)).toBe(expected);
});

test("normalizes valid cloud candidates and removes invalid boxes", () => {
  expect(normalizeDetectionResult({
    summary: "检测到两个候选标识",
    candidates: [
      {
        label: "小心地滑",
        category: "警告标识",
        confidence: 0.91,
        description: "黄色三角形警告牌",
        standardEligibility: "likely",
        standardReason: "属于安全警示类标识",
        box: { left: 120, top: 80, right: 540, bottom: 620 },
      },
      {
        label: "无效区域",
        category: "其他",
        confidence: 0.4,
        description: "坐标顺序错误",
        standardEligibility: "unknown",
        standardReason: "无法确定适用标准",
        box: { left: 800, top: 100, right: 200, bottom: 300 },
      },
    ],
  })).toEqual({
    summary: "检测到两个候选标识",
    candidates: [
      {
        id: "candidate-1",
        label: "小心地滑",
        category: "safety-warning",
        confidence: 0.91,
        description: "黄色三角形警告牌",
        box: { left: 0.12, top: 0.08, width: 0.42, height: 0.54 },
        assessment: {
          accessibilityEnabled: true,
          standardEligibility: "likely",
          standardReason: "属于安全警示类标识",
        },
      },
    ],
  });
});

test("limits detection output to eight candidates and clamps confidence", () => {
  const candidates = Array.from({ length: 10 }, (_, index) => ({
    label: `候选 ${index + 1}`,
    category: "安全标识",
    confidence: 1.4,
    description: "候选区域",
    standardEligibility: "likely" as const,
    standardReason: "属于安全标识",
    box: { left: 0, top: 0, right: 500, bottom: 500 },
  }));

  const result = normalizeDetectionResult({ summary: "多个候选", candidates });

  expect(result.candidates).toHaveLength(8);
  expect(result.candidates[0]?.confidence).toBe(1);
});

test("clamps negative confidence to zero", () => {
  const result = normalizeDetectionResult({
    summary: "检测到低置信度候选",
    candidates: [{
      label: "低置信度标识",
      category: "安全标识",
      confidence: -0.25,
      description: "置信度低于零",
      standardEligibility: "unlikely",
      standardReason: "不太可能适用标准",
      box: { left: 0, top: 0, right: 500, bottom: 500 },
    }],
  });

  expect(result.candidates[0]?.confidence).toBe(0);
});

test.each([
  ["missing standardEligibility", { standardReason: "适用性未知" }],
  ["invalid standardEligibility", { standardEligibility: "possible", standardReason: "适用性未知" }],
  ["empty standardReason", { standardEligibility: "unknown", standardReason: "" }],
])("rejects a cloud candidate with %s", (_case, standardAssessment) => {
  expect(() => normalizeDetectionResult({
    summary: "检测到候选",
    candidates: [{
      label: "候选标识",
      category: "信息标识",
      confidence: 0.8,
      description: "用于校验 schema",
      ...standardAssessment,
      box: { left: 0, top: 0, right: 500, bottom: 500 },
    }],
  })).toThrow();
});

test("keeps a wayfinding sign and adds accessibility plus standard eligibility", () => {
  const result = normalizeDetectionResult({
    summary: "检测到洗手间导向牌",
    candidates: [{
      label: "洗手间",
      category: "导向标识",
      confidence: 0.94,
      description: "带方向箭头和男女卫生间图形",
      standardEligibility: "likely",
      standardReason: "包含公共信息图形符号",
      box: { left: 100, top: 100, right: 600, bottom: 500 },
    }],
  });

  expect(result.candidates[0]).toEqual(expect.objectContaining({
    category: "wayfinding",
    assessment: {
      accessibilityEnabled: true,
      standardEligibility: "likely",
      standardReason: "包含公共信息图形符号",
    },
  }));
});

test("maps an unknown model category to other-sign instead of dropping it", () => {
  const result = normalizeDetectionResult({
    summary: "检测到标识",
    candidates: [{
      label: "访客登记",
      category: "自定义告示牌",
      confidence: 0.8,
      description: "独立设置的信息牌",
      standardEligibility: "unknown",
      standardReason: "无法确定适用标准",
      box: { left: 10, top: 10, right: 400, bottom: 400 },
    }],
  });

  expect(result.candidates[0]?.category).toBe("other-sign");
});

test("sorts by clamped confidence before limiting candidates", () => {
  const candidates = Array.from({ length: 9 }, (_, index) => ({
    label: `候选 ${index + 1}`,
    category: "information-notice",
    confidence: index === 8 ? 1.4 : 0.1 + index * 0.01,
    description: "候选区域",
    standardEligibility: "unknown" as const,
    standardReason: "建议按场景判断",
    box: { left: 0, top: 0, right: 500, bottom: 500 },
  }));

  const result = normalizeDetectionResult({ summary: "九个候选", candidates });

  expect(result.candidates).toHaveLength(8);
  expect(result.candidates[0]).toEqual(expect.objectContaining({
    label: "候选 9",
    confidence: 1,
  }));
  expect(result.candidates.map(({ label }) => label)).not.toContain("候选 1");
});

test("uses fixed categories for Responses structured output without changing chat normalization", () => {
  const unknownCategoryCandidate = {
    summary: "检测到标识",
    candidates: [{
      label: "访客登记",
      category: "自定义告示牌",
      confidence: 0.8,
      description: "独立设置的信息牌",
      standardEligibility: "unknown",
      standardReason: "无法确定适用标准",
      box: { left: 10, top: 10, right: 400, bottom: 400 },
    }],
  };

  expect(cloudStructuredDetectionSchema).toBeDefined();
  expect(cloudStructuredDetectionSchema.safeParse(unknownCategoryCandidate).success).toBe(false);
  expect(normalizeDetectionResult(unknownCategoryCandidate).candidates[0]?.category).toBe("other-sign");
});
