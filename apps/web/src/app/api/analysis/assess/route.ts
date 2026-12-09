import { NextResponse } from "next/server";
import { parseAssessmentCandidate } from "@/domain/accessibility-assessment";
import { getAiProviderSetupError, parseAnalysisImageRequest } from "@/server/analysis-api-request";
import { assessSignAccessibilityWithOpenAI } from "@/server/openai-accessibility-assessor";

export const runtime = "nodejs";

const unconfiguredMessage = "云端评分尚未配置，请设置 AI_API_KEY；第三方兼容服务同时设置 AI_BASE_URL。";
const invalidCandidateMessage = "候选标识信息无效，请重新选择后再评分。";

export async function POST(request: Request) {
  const setupError = getAiProviderSetupError(unconfiguredMessage);
  if (setupError) return setupError;

  const parsed = await parseAnalysisImageRequest(request);
  if (!parsed.ok) return parsed.response;

  const candidateText = parsed.formData.get("candidate");
  if (typeof candidateText !== "string") {
    return NextResponse.json({ error: invalidCandidateMessage }, { status: 400 });
  }

  let candidate;
  try {
    candidate = parseAssessmentCandidate(candidateText);
  } catch {
    return NextResponse.json({ error: invalidCandidateMessage }, { status: 400 });
  }

  try {
    const result = await assessSignAccessibilityWithOpenAI({
      ...parsed.image,
      candidate,
    });
    return NextResponse.json(result);
  } catch (error) {
    console.error("Cloud accessibility assessment failed", error);
    return NextResponse.json(
      { error: "云端适老化评分失败。请检查 API 配置、网络连接后重试。" },
      { status: 502 },
    );
  }
}
