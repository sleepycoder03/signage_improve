import { z } from "zod";
import { signCategories } from "./sign-categories";

export const assessmentDimensions = [
  { key: "visual-contrast", cloudKey: "visualContrast", label: "视觉辨识与对比度", maxScore: 25 },
  { key: "text-readability", cloudKey: "textReadability", label: "文字可读性", maxScore: 25 },
  { key: "semantic-clarity", cloudKey: "semanticClarity", label: "图形与语义清晰度", maxScore: 20 },
  { key: "information-simplicity", cloudKey: "informationSimplicity", label: "信息简洁性", maxScore: 15 },
  { key: "environment-visibility", cloudKey: "environmentVisibility", label: "布置位置与环境可见性", maxScore: 15 },
] as const;

const assessmentTextSchema = z.string().trim().min(1);

function dimensionSchema(maxScore: number) {
  return z.object({
    score: z.number().int().min(0).max(maxScore),
    evidence: assessmentTextSchema,
    recommendation: assessmentTextSchema,
  });
}

export const cloudAccessibilityAssessmentSchema = z.object({
  summary: assessmentTextSchema,
  strengths: z.array(assessmentTextSchema).max(3),
  issues: z.array(assessmentTextSchema).max(3),
  limitations: z.array(assessmentTextSchema).min(1).max(3),
  dimensions: z.object({
    visualContrast: dimensionSchema(25),
    textReadability: dimensionSchema(25),
    semanticClarity: dimensionSchema(20),
    informationSimplicity: dimensionSchema(15),
    environmentVisibility: dimensionSchema(15),
  }),
});

const normalizedBoxSchema = z.object({
  left: z.number().min(0).max(1),
  top: z.number().min(0).max(1),
  width: z.number().positive().max(1),
  height: z.number().positive().max(1),
}).refine(({ left, width }) => left + width <= 1, {
  message: "候选标识横向边框超出图片范围",
  path: ["width"],
}).refine(({ top, height }) => top + height <= 1, {
  message: "候选标识纵向边框超出图片范围",
  path: ["height"],
});

export const assessmentCandidateSchema = z.object({
  id: z.string().trim().min(1),
  label: z.string().trim().min(1),
  category: z.enum(signCategories),
  description: z.string().trim().min(1),
  box: normalizedBoxSchema,
});

export const assessmentGradeBands = [
  { name: "优秀", minScore: 90, range: "90–100", tone: "excellent" },
  { name: "良好", minScore: 80, range: "80–89", tone: "good" },
  { name: "合格", minScore: 70, range: "70–79", tone: "qualified" },
  { name: "需改进", minScore: 60, range: "60–69", tone: "improve" },
  { name: "不适老", minScore: 0, range: "0–59", tone: "poor" },
] as const;

export type AssessmentCandidate = z.infer<typeof assessmentCandidateSchema>;
export type AccessibilityAssessmentGrade = typeof assessmentGradeBands[number]["name"];
export type AssessmentDimensionKey = typeof assessmentDimensions[number]["key"];

export interface AccessibilityAssessmentDimension {
  key: AssessmentDimensionKey;
  label: string;
  score: number;
  maxScore: number;
  evidence: string;
  recommendation: string;
}

export interface AccessibilityAssessmentResult {
  candidateId: string;
  overallScore: number;
  grade: AccessibilityAssessmentGrade;
  summary: string;
  strengths: string[];
  issues: string[];
  limitations: string[];
  dimensions: AccessibilityAssessmentDimension[];
}

export function assessmentGrade(score: number): AccessibilityAssessmentGrade {
  return assessmentGradeBands.find((band) => score >= band.minScore)?.name ?? "不适老";
}

export function parseAssessmentCandidate(content: string): AssessmentCandidate {
  let parsed: unknown;
  try {
    parsed = JSON.parse(content);
  } catch {
    throw new Error("候选标识信息不是合法 JSON");
  }
  return assessmentCandidateSchema.parse(parsed);
}

export function normalizeAccessibilityAssessment(
  candidateId: string,
  input: unknown,
): AccessibilityAssessmentResult {
  const parsed = cloudAccessibilityAssessmentSchema.parse(input);
  const dimensions = assessmentDimensions.map((definition) => ({
    key: definition.key,
    label: definition.label,
    maxScore: definition.maxScore,
    ...parsed.dimensions[definition.cloudKey],
  }));
  const overallScore = dimensions.reduce((total, dimension) => total + dimension.score, 0);

  return {
    candidateId,
    overallScore,
    grade: assessmentGrade(overallScore),
    summary: parsed.summary,
    strengths: parsed.strengths,
    issues: parsed.issues,
    limitations: parsed.limitations,
    dimensions,
  };
}
