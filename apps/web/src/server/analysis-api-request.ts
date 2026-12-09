import { NextResponse } from "next/server";
import { validateImageFile } from "@/domain/upload-policy";
import { resolveAiProviderConfig } from "./ai-provider-config";

interface ImageUpload {
  arrayBuffer(): Promise<ArrayBuffer>;
  type: string;
  size: number;
}

export type ParsedAnalysisImageRequest =
  | {
      ok: true;
      formData: FormData;
      image: { bytes: Uint8Array; mimeType: string };
    }
  | { ok: false; response: NextResponse };

function isImageUpload(value: FormDataEntryValue | null): value is FormDataEntryValue & ImageUpload {
  return typeof value === "object"
    && value !== null
    && "arrayBuffer" in value
    && typeof value.arrayBuffer === "function"
    && "type" in value
    && typeof value.type === "string"
    && "size" in value
    && typeof value.size === "number";
}

export function getAiProviderSetupError(unconfiguredMessage: string): NextResponse | null {
  try {
    if (resolveAiProviderConfig()) return null;
    return NextResponse.json({ error: unconfiguredMessage }, { status: 503 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "未知配置错误。";
    return NextResponse.json(
      { error: `AI 服务配置错误：${message}` },
      { status: 503 },
    );
  }
}

export async function parseAnalysisImageRequest(
  request: Request,
): Promise<ParsedAnalysisImageRequest> {
  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return {
      ok: false,
      response: NextResponse.json({ error: "无法读取上传内容。" }, { status: 400 }),
    };
  }

  const image = formData.get("image");
  if (!isImageUpload(image)) {
    return {
      ok: false,
      response: NextResponse.json({ error: "请选择一张现场照片。" }, { status: 400 }),
    };
  }

  const validation = validateImageFile(image);
  if (!validation.ok) {
    return {
      ok: false,
      response: NextResponse.json({ error: validation.message }, { status: 400 }),
    };
  }

  try {
    return {
      ok: true,
      formData,
      image: {
        bytes: new Uint8Array(await image.arrayBuffer()),
        mimeType: image.type,
      },
    };
  } catch {
    return {
      ok: false,
      response: NextResponse.json({ error: "无法读取上传图片。" }, { status: 400 }),
    };
  }
}
