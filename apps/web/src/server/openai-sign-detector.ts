import type OpenAI from "openai";
import { zodTextFormat } from "openai/helpers/zod";
import { cloudStructuredDetectionSchema, normalizeDetectionResult, type SignDetectionResult } from "@/domain/sign-detection";
import { resolveAiProviderConfig, type AiProviderConfig } from "./ai-provider-config";
import { createVisionClient, parseJsonResponse, toImageDataUrl } from "./openai-vision";

export const detectionPrompt = `分析这张现场照片，定位其中所有具有独立载体，并具有明确指引、识别、提示或管理用途的实体标识。

纳入范围包括：安全警示、消防应急、交通管制、导向寻路、门牌楼层、卫生间或其他公共设施、信息公告、商业服务，以及其他有明确用途的实体标识。
排除范围包括：大面积广告、纯品牌 Logo、没有独立载体的普通环境文字、装饰文字或图案。
普通导向牌、门牌、楼层牌、卫生间牌不得因非安全标识被排除。

要求：
1. 只返回照片中真实可见、符合上述定义的实体标识。
2. 每个候选框使用 0 到 1000 的归一化坐标，left/top 是左上角，right/bottom 是右下角。
3. 候选框要尽量贴合完整标识外边缘，包含标识上的文字和图形，但不要包含大面积环境背景。
4. confidence 是 0 到 1 的识别置信度。
5. 最多返回 8 个候选，按置信度从高到低排列。
6. 如果没有可靠候选，返回空 candidates，并在 summary 中说明原因。
7. label 使用照片中可辨认的标识名称；无法读清文字时，用图形或用途描述。
8. category 只能使用以下 9 个英文值之一：safety-warning、fire-emergency、traffic-control、wayfinding、room-identification、public-facility、information-notice、commercial-service、other-sign。
9. standardEligibility 只能使用 likely、unlikely、unknown。只有 safety-warning 和 fire-emergency 可以根据画面使用 likely 或 unknown；其他类别必须使用 unlikely，因为它们只进行适老化评分。
10. standardReason 简要说明评分路径：非安全类别说明“不使用国家标准评分”；安全／警示或消防／应急类别说明需要核验系统内置标准。不得编造标准编号，也不得声称已依据某项未提供的标准完成合规判断。`;

export const chatJsonInstruction = `

只输出一个合法 JSON 对象，不要输出 Markdown 或解释。JSON 必须严格使用以下结构：
{"summary":"识别摘要","candidates":[{"label":"标识名称","category":"wayfinding","confidence":0.95,"description":"可见特征","standardEligibility":"unknown","standardReason":"检索建议理由","box":{"left":0,"top":0,"right":1000,"bottom":1000}}]}
category 和 standardEligibility 必须使用上文限定值；坐标、置信度与最多返回 8 个候选的要求保持不变。`;

interface DetectSignsInput {
  bytes: Uint8Array;
  mimeType: string;
}

export function parseCloudDetectionText(content: string): SignDetectionResult {
  return normalizeDetectionResult(parseJsonResponse(content));
}

async function detectWithResponses(client: OpenAI, config: AiProviderConfig, imageUrl: string) {
  const response = await client.responses.parse({
    model: config.model,
    input: [{
      role: "user",
      content: [
        { type: "input_text", text: detectionPrompt },
        { type: "input_image", image_url: imageUrl, detail: "high" },
      ],
    }],
    text: {
      format: zodTextFormat(cloudStructuredDetectionSchema, "sign_detection"),
    },
  });

  if (!response.output_parsed) {
    throw new Error("The vision model returned no structured detection result.");
  }

  return normalizeDetectionResult(response.output_parsed);
}

async function detectWithChatCompletions(client: OpenAI, config: AiProviderConfig, imageUrl: string) {
  const response = await client.chat.completions.create({
    model: config.model,
    messages: [{
      role: "user",
      content: [
        { type: "text", text: `${detectionPrompt}${chatJsonInstruction}` },
        { type: "image_url", image_url: { url: imageUrl, detail: "high" } },
      ],
    }],
  });
  const content = response.choices[0]?.message.content;

  if (!content) {
    throw new Error("The compatible vision provider returned no text result.");
  }

  return parseCloudDetectionText(content);
}

export async function detectSignsWithOpenAI({ bytes, mimeType }: DetectSignsInput): Promise<SignDetectionResult> {
  const config = resolveAiProviderConfig();
  if (!config) throw new Error("AI provider is not configured.");

  const client = createVisionClient(config);
  const imageUrl = toImageDataUrl(bytes, mimeType);

  return config.mode === "chat-completions"
    ? detectWithChatCompletions(client, config, imageUrl)
    : detectWithResponses(client, config, imageUrl);
}
