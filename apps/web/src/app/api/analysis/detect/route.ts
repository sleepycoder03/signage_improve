import { NextResponse } from "next/server";
import { detectSignsWithOpenAI } from "@/server/openai-sign-detector";
import { getAiProviderSetupError, parseAnalysisImageRequest } from "@/server/analysis-api-request";

export const runtime = "nodejs";

const unconfiguredMessage = "云端识别尚未配置，请设置 AI_API_KEY；第三方兼容服务同时设置 AI_BASE_URL。";

export async function POST(request: Request) {
  const setupError = getAiProviderSetupError(unconfiguredMessage);
  if (setupError) return setupError;

  const parsed = await parseAnalysisImageRequest(request);
  if (!parsed.ok) return parsed.response;

  try {
    const result = await detectSignsWithOpenAI(parsed.image);
    return NextResponse.json(result);
  } catch (error) {
    console.error("Cloud sign detection failed", error);
    return NextResponse.json(
      { error: "云端识别失败。请检查 API 配置、网络连接后重试。" },
      { status: 502 },
    );
  }
}
