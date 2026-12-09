import { z } from "zod";

import { normalizeSignCategory, signCategories, type SignCategory } from "./sign-categories";

const standardEligibilitySchema = z.enum(["likely", "unlikely", "unknown"]);

const cloudCandidateSchema = z.object({
  label: z.string().min(1),
  category: z.string().min(1),
  confidence: z.number(),
  description: z.string().min(1),
  standardEligibility: standardEligibilitySchema,
  standardReason: z.string().min(1),
  box: z.object({
    left: z.number(),
    top: z.number(),
    right: z.number(),
    bottom: z.number(),
  }),
});

export const cloudDetectionSchema = z.object({
  summary: z.string().min(1),
  candidates: z.array(cloudCandidateSchema),
});

export const cloudStructuredDetectionSchema = cloudDetectionSchema.extend({
  candidates: z.array(cloudCandidateSchema.extend({
    category: z.enum(signCategories),
  })),
});

export interface DetectionBox {
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface SignCandidate {
  id: string;
  label: string;
  category: SignCategory;
  confidence: number;
  description: string;
  box: DetectionBox;
  assessment: {
    accessibilityEnabled: true;
    standardEligibility: z.infer<typeof standardEligibilitySchema>;
    standardReason: string;
  };
}

export interface SignDetectionResult {
  summary: string;
  candidates: SignCandidate[];
}

function clampConfidence(confidence: number) {
  return Math.min(1, Math.max(0, confidence));
}

export function normalizeDetectionResult(input: unknown): SignDetectionResult {
  const parsed = cloudDetectionSchema.parse(input);
  const candidates = parsed.candidates
    .filter(({ box }) => (
      box.left >= 0
      && box.top >= 0
      && box.right <= 1000
      && box.bottom <= 1000
      && box.right > box.left
      && box.bottom > box.top
    ))
    .map((candidate) => ({
      ...candidate,
      confidence: clampConfidence(candidate.confidence),
    }))
    .sort((left, right) => right.confidence - left.confidence)
    .slice(0, 8)
    .map((candidate, index) => ({
      id: `candidate-${index + 1}`,
      label: candidate.label,
      category: normalizeSignCategory(candidate.category),
      confidence: candidate.confidence,
      description: candidate.description,
      box: {
        left: candidate.box.left / 1000,
        top: candidate.box.top / 1000,
        width: (candidate.box.right - candidate.box.left) / 1000,
        height: (candidate.box.bottom - candidate.box.top) / 1000,
      },
      assessment: {
        accessibilityEnabled: true as const,
        standardEligibility: candidate.standardEligibility,
        standardReason: candidate.standardReason,
      },
    }));

  return { summary: parsed.summary, candidates };
}
