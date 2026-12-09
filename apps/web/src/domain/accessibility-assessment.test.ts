import { expect, test } from "vitest";
import {
  assessmentGrade,
  normalizeAccessibilityAssessment,
  parseAssessmentCandidate,
} from "./accessibility-assessment";

const cloudResult = {
  summary: "整体清晰，但文字偏小。",
  strengths: ["图形含义明确"],
  issues: ["远距离文字不易识别"],
  limitations: ["无法从单张照片确定实际字号"],
  dimensions: {
    visualContrast: {
      score: 22,
      evidence: "标识与墙面区分明显",
      recommendation: "保持当前高对比配色",
    },
    textReadability: {
      score: 18,
      evidence: "文字可见但相对偏小",
      recommendation: "增大主要文字",
    },
    semanticClarity: {
      score: 17,
      evidence: "箭头方向明确",
      recommendation: "补充目的地文字",
    },
    informationSimplicity: {
      score: 13,
      evidence: "信息层级较少",
      recommendation: "删除次要装饰",
    },
    environmentVisibility: {
      score: 12,
      evidence: "安装位置可见",
      recommendation: "减少附近背景干扰",
    },
  },
};

test("computes the total and grade on the server", () => {
  const result = normalizeAccessibilityAssessment("candidate-1", cloudResult);

  expect(result.overallScore).toBe(82);
  expect(result.grade).toBe("良好");
  expect(result.dimensions.map(({ maxScore }) => maxScore)).toEqual([25, 25, 20, 15, 15]);
  expect(result.dimensions.map(({ label }) => label)).toEqual([
    "视觉辨识与对比度",
    "文字可读性",
    "图形与语义清晰度",
    "信息简洁性",
    "布置位置与环境可见性",
  ]);
});

test("maps score boundaries to stable grades", () => {
  expect(assessmentGrade(100)).toBe("优秀");
  expect(assessmentGrade(90)).toBe("优秀");
  expect(assessmentGrade(89)).toBe("良好");
  expect(assessmentGrade(80)).toBe("良好");
  expect(assessmentGrade(79)).toBe("合格");
  expect(assessmentGrade(70)).toBe("合格");
  expect(assessmentGrade(69)).toBe("需改进");
  expect(assessmentGrade(60)).toBe("需改进");
  expect(assessmentGrade(59)).toBe("不适老");
});

test("rejects a score above its dimension maximum", () => {
  expect(() => normalizeAccessibilityAssessment("candidate-1", {
    ...cloudResult,
    dimensions: {
      ...cloudResult.dimensions,
      semanticClarity: { ...cloudResult.dimensions.semanticClarity, score: 21 },
    },
  })).toThrow();
});

test("rejects fractional scores and empty evidence", () => {
  expect(() => normalizeAccessibilityAssessment("candidate-1", {
    ...cloudResult,
    dimensions: {
      ...cloudResult.dimensions,
      visualContrast: {
        ...cloudResult.dimensions.visualContrast,
        score: 20.5,
        evidence: "",
      },
    },
  })).toThrow();
});

test("validates a normalized candidate box", () => {
  expect(parseAssessmentCandidate(JSON.stringify({
    id: "candidate-1",
    label: "安全出口",
    category: "fire-emergency",
    description: "绿色出口标识",
    box: { left: 0.1, top: 0.2, width: 0.4, height: 0.3 },
  }))).toEqual(expect.objectContaining({ id: "candidate-1", category: "fire-emergency" }));
});

test("rejects a candidate box extending outside the image", () => {
  expect(() => parseAssessmentCandidate(JSON.stringify({
    id: "candidate-1",
    label: "安全出口",
    category: "fire-emergency",
    description: "绿色出口标识",
    box: { left: 0.8, top: 0.2, width: 0.4, height: 0.3 },
  }))).toThrow();
});

test("rejects malformed candidate JSON", () => {
  expect(() => parseAssessmentCandidate("not-json")).toThrow("候选标识信息不是合法 JSON");
});
