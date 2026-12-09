import { render, screen } from "@testing-library/react";
import { afterEach } from "vitest";
import userEvent from "@testing-library/user-event";
import { NewAnalysisPage } from "./new-analysis-page";

const firstCandidate = {
  id: "candidate-1",
  label: "小心地滑",
  category: "safety-warning",
  confidence: 0.93,
  description: "黄色三角形警告牌",
  box: { left: 0.2, top: 0.15, width: 0.4, height: 0.55 },
  assessment: {
    accessibilityEnabled: true,
    standardEligibility: "likely",
    standardReason: "安全警示类别需要核验系统内置标准。",
  },
};

const secondCandidate = {
  id: "candidate-2",
  label: "安全出口",
  category: "fire-emergency",
  confidence: 0.88,
  description: "绿色安全出口标识",
  box: { left: 0.65, top: 0.2, width: 0.25, height: 0.25 },
  assessment: {
    accessibilityEnabled: true,
    standardEligibility: "likely",
    standardReason: "消防应急类别需要核验系统内置标准。",
  },
};

const assessmentResult = {
  candidateId: "candidate-1",
  overallScore: 82,
  grade: "良好",
  summary: "整体清晰，但文字偏小。",
  strengths: ["图形含义明确"],
  issues: ["远距离文字不易识别"],
  limitations: ["无法从单张照片确定实际字号"],
  dimensions: [
    { key: "visual-contrast", label: "视觉辨识与对比度", score: 22, maxScore: 25, evidence: "标识与墙面区分明显", recommendation: "保持当前高对比配色" },
    { key: "text-readability", label: "文字可读性", score: 18, maxScore: 25, evidence: "文字可见但相对偏小", recommendation: "增大主要文字" },
    { key: "semantic-clarity", label: "图形与语义清晰度", score: 17, maxScore: 20, evidence: "警告图形含义明确", recommendation: "保持图文含义一致" },
    { key: "information-simplicity", label: "信息简洁性", score: 13, maxScore: 15, evidence: "信息层级较少", recommendation: "删除次要装饰" },
    { key: "environment-visibility", label: "布置位置与环境可见性", score: 12, maxScore: 15, evidence: "安装位置可见", recommendation: "减少附近背景干扰" },
  ],
};

const secondAssessmentResult = {
  ...assessmentResult,
  candidateId: "candidate-2",
};

function detectionResponse(candidates = [firstCandidate]) {
  return {
    ok: true,
    json: async () => ({ summary: `检测到 ${candidates.length} 个标识`, candidates }),
  };
}

function stubPreviewUrl() {
  vi.stubGlobal("URL", {
    ...URL,
    createObjectURL: vi.fn(() => "blob:preview"),
    revokeObjectURL: vi.fn(),
  });
}

afterEach(() => {
  vi.unstubAllGlobals();
});

test("shows the full analysis journey and keeps detection disabled before selection", () => {
  render(<NewAnalysisPage />);

  for (const label of ["上传照片", "确认目标标识", "执行评估", "优化报告"]) {
    expect(screen.getByText(label)).toBeInTheDocument();
  }
  expect(screen.queryByText("校正图像")).not.toBeInTheDocument();
  expect(screen.getByLabelText("选择现场照片")).toBeInTheDocument();
  expect(screen.getByText(/JPG、PNG、WebP/)).toBeInTheDocument();
  expect(screen.getByText("请上传包含一个或多个实体标识的原始环境照片")).toBeInTheDocument();
  expect(screen.queryByText("请上传包含一个或多个安全标识的原始环境照片")).not.toBeInTheDocument();
  expect(screen.getByText(/云端模型/)).toBeInTheDocument();
  expect(screen.getByText(/避免严重反光/)).toBeInTheDocument();
  expect(screen.getByRole("img", { name: /拍摄样例/ })).toBeInTheDocument();
  expect(screen.getByText("拍摄样例：正对标识、画面清晰并保留少量周边环境")).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "开始识别候选标识" })).toBeDisabled();
  expect(screen.queryByRole("button", { name: /确认目标/ })).not.toBeInTheDocument();
});

test("accepts a valid image and enables the next action", async () => {
  const user = userEvent.setup();
  render(<NewAnalysisPage />);
  const file = new File(["image"], "corridor-sign.jpg", { type: "image/jpeg" });

  await user.upload(screen.getByLabelText("选择现场照片"), file);

  expect(screen.getByText("corridor-sign.jpg")).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "开始识别候选标识" })).toBeEnabled();
});

test("uploads the image to cloud detection and switches to the standalone candidate step", async () => {
  const user = userEvent.setup();
  const fetchMock = vi.fn().mockResolvedValue(detectionResponse());
  vi.stubGlobal("fetch", fetchMock);
  stubPreviewUrl();

  render(<NewAnalysisPage />);
  const file = new File(["image"], "warning-sign.jpg", { type: "image/jpeg" });
  await user.upload(screen.getByLabelText("选择现场照片"), file);
  await user.click(screen.getByRole("button", { name: "开始识别候选标识" }));

  expect(await screen.findByRole("heading", { name: "确认候选标识" })).toBeInTheDocument();
  expect(screen.queryByLabelText("选择现场照片")).not.toBeInTheDocument();
  expect(screen.queryByText(/拍摄质量建议/)).not.toBeInTheDocument();
  expect(screen.getByRole("button", { name: /小心地滑/ })).toHaveAttribute("aria-pressed", "true");
  expect(screen.getByRole("img", { name: "小心地滑提取预览" })).toBeInTheDocument();
  expect(screen.getByRole("button", { name: /确认目标，开始适老化评估/ })).toBeEnabled();
  expect(screen.getByRole("button", { name: /返回上一步/ })).toBeEnabled();
  expect(fetchMock).toHaveBeenCalledWith("/api/analysis/detect", expect.objectContaining({ method: "POST" }));
});

test("returns from the candidate step to the upload step while keeping detection results", async () => {
  const user = userEvent.setup();
  const fetchMock = vi.fn().mockResolvedValue(detectionResponse());
  vi.stubGlobal("fetch", fetchMock);
  stubPreviewUrl();

  render(<NewAnalysisPage />);
  await user.upload(
    screen.getByLabelText("选择现场照片"),
    new File(["image"], "warning-sign.jpg", { type: "image/jpeg" }),
  );
  await user.click(screen.getByRole("button", { name: "开始识别候选标识" }));
  await user.click(await screen.findByRole("button", { name: /返回上一步/ }));

  expect(screen.getByText("已选择现场照片")).toBeInTheDocument();
  expect(screen.getByText("warning-sign.jpg")).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "查看候选标识" })).toBeEnabled();
  expect(screen.queryByRole("button", { name: "开始识别候选标识" })).not.toBeInTheDocument();

  await user.click(screen.getByRole("button", { name: "查看候选标识" }));

  expect(await screen.findByRole("heading", { name: "确认候选标识" })).toBeInTheDocument();
  expect(fetchMock).toHaveBeenCalledTimes(1);
});

test("re-uploading an image clears the kept detection results", async () => {
  const user = userEvent.setup();
  const fetchMock = vi.fn().mockResolvedValue(detectionResponse());
  vi.stubGlobal("fetch", fetchMock);
  stubPreviewUrl();

  render(<NewAnalysisPage />);
  await user.upload(
    screen.getByLabelText("选择现场照片"),
    new File(["image"], "warning-sign.jpg", { type: "image/jpeg" }),
  );
  await user.click(screen.getByRole("button", { name: "开始识别候选标识" }));
  await user.click(await screen.findByRole("button", { name: /返回上一步/ }));

  expect(screen.getByText("warning-sign.jpg")).toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "开始识别候选标识" })).not.toBeInTheDocument();

  await user.click(screen.getByRole("button", { name: "移除已选照片" }));
  await user.upload(
    screen.getByLabelText("选择现场照片"),
    new File(["image"], "corridor-sign.jpg", { type: "image/jpeg" }),
  );

  expect(screen.getByText("corridor-sign.jpg")).toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "查看候选标识" })).not.toBeInTheDocument();
  expect(screen.getByRole("button", { name: "开始识别候选标识" })).toBeEnabled();
});

test("confirms the target on the candidate step and starts the assessment automatically", async () => {
  const user = userEvent.setup();
  const fetchMock = vi.fn()
    .mockResolvedValueOnce(detectionResponse())
    .mockResolvedValueOnce({ ok: true, json: async () => assessmentResult });
  vi.stubGlobal("fetch", fetchMock);
  stubPreviewUrl();

  render(<NewAnalysisPage />);
  const file = new File(["image"], "warning-sign.jpg", { type: "image/jpeg" });
  await user.upload(screen.getByLabelText("选择现场照片"), file);
  await user.click(screen.getByRole("button", { name: "开始识别候选标识" }));
  await user.click(await screen.findByRole("button", { name: /确认目标，开始适老化评估/ }));

  expect(screen.queryByRole("heading", { name: "确认候选标识" })).not.toBeInTheDocument();
  expect(screen.getByRole("heading", { name: "适老化评分" })).toBeInTheDocument();
  expect(screen.getByText("当前评分目标：小心地滑")).toBeInTheDocument();

  expect(await screen.findByText("适老化得分")).toBeInTheDocument();
  expect(screen.getByText("82")).toBeInTheDocument();
  expect(screen.getByText("良好")).toBeInTheDocument();
  for (const label of ["视觉辨识与对比度", "文字可读性", "图形与语义清晰度", "信息简洁性", "布置位置与环境可见性"]) {
    expect(screen.getByText(label)).toBeInTheDocument();
  }
  expect(screen.getByText("标识与墙面区分明显")).toBeInTheDocument();
  expect(screen.getByText("增大主要文字")).toBeInTheDocument();
  expect(screen.getByText("AI 视觉评估不能替代实地测量")).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "重新评分" })).toBeEnabled();
  expect(screen.getByRole("button", { name: /开始新的分析/ })).toBeEnabled();

  expect(fetchMock).toHaveBeenNthCalledWith(2, "/api/analysis/assess", expect.objectContaining({ method: "POST" }));
  const requestBody = fetchMock.mock.calls[1][1]?.body as FormData;
  expect(requestBody.get("image")).toBe(file);
  expect(JSON.parse(String(requestBody.get("candidate")))).toEqual(expect.objectContaining({
    id: "candidate-1",
    category: "safety-warning",
  }));
});

test("shows the assessment error on its own step without revealing the candidate step", async () => {
  const user = userEvent.setup();
  const fetchMock = vi.fn()
    .mockResolvedValueOnce(detectionResponse())
    .mockResolvedValueOnce({
      ok: false,
      json: async () => ({ error: "云端适老化评分失败。请检查 API 配置、网络连接后重试。" }),
    });
  vi.stubGlobal("fetch", fetchMock);
  stubPreviewUrl();

  render(<NewAnalysisPage />);
  await user.upload(
    screen.getByLabelText("选择现场照片"),
    new File(["image"], "warning-sign.jpg", { type: "image/jpeg" }),
  );
  await user.click(screen.getByRole("button", { name: "开始识别候选标识" }));
  await user.click(await screen.findByRole("button", { name: /确认目标，开始适老化评估/ }));

  expect(await screen.findByRole("alert")).toHaveTextContent("云端适老化评分失败");
  expect(screen.getByRole("heading", { name: "适老化评分" })).toBeInTheDocument();
  expect(screen.queryByRole("heading", { name: "确认候选标识" })).not.toBeInTheDocument();
  expect(screen.getByRole("button", { name: /返回上一步/ })).toBeEnabled();
});

test("keeps the assessment result when going back and re-confirms with a fresh assessment", async () => {
  const user = userEvent.setup();
  const fetchMock = vi.fn()
    .mockResolvedValueOnce(detectionResponse())
    .mockResolvedValueOnce({ ok: true, json: async () => assessmentResult })
    .mockResolvedValueOnce({ ok: true, json: async () => assessmentResult });
  vi.stubGlobal("fetch", fetchMock);
  stubPreviewUrl();

  render(<NewAnalysisPage />);
  await user.upload(
    screen.getByLabelText("选择现场照片"),
    new File(["image"], "warning-sign.jpg", { type: "image/jpeg" }),
  );
  await user.click(screen.getByRole("button", { name: "开始识别候选标识" }));
  await user.click(await screen.findByRole("button", { name: /确认目标，开始适老化评估/ }));
  expect(await screen.findByText("适老化得分")).toBeInTheDocument();

  await user.click(screen.getByRole("button", { name: /返回上一步/ }));
  expect(screen.getByRole("heading", { name: "确认候选标识" })).toBeInTheDocument();

  await user.click(screen.getByRole("button", { name: /确认目标，开始适老化评估/ }));
  expect(await screen.findByText("适老化得分")).toBeInTheDocument();
  expect(fetchMock).toHaveBeenCalledTimes(3);
  expect(fetchMock).toHaveBeenNthCalledWith(3, "/api/analysis/assess", expect.objectContaining({ method: "POST" }));
});

test("clears an existing assessment when the user selects another candidate and re-confirms", async () => {
  const user = userEvent.setup();
  const fetchMock = vi.fn()
    .mockResolvedValueOnce(detectionResponse([firstCandidate, secondCandidate]))
    .mockResolvedValueOnce({ ok: true, json: async () => assessmentResult })
    .mockResolvedValueOnce({ ok: true, json: async () => secondAssessmentResult });
  vi.stubGlobal("fetch", fetchMock);
  stubPreviewUrl();

  render(<NewAnalysisPage />);
  await user.upload(
    screen.getByLabelText("选择现场照片"),
    new File(["image"], "two-signs.jpg", { type: "image/jpeg" }),
  );
  await user.click(screen.getByRole("button", { name: "开始识别候选标识" }));
  await user.click(await screen.findByRole("button", { name: /确认目标，开始适老化评估/ }));
  expect(await screen.findByText("适老化得分")).toBeInTheDocument();

  await user.click(screen.getByRole("button", { name: /返回上一步/ }));
  await user.click(screen.getByRole("button", { name: "聚焦 安全出口" }));
  await user.click(screen.getByRole("button", { name: /确认目标，开始适老化评估/ }));

  expect(screen.getByText("当前评分目标：安全出口")).toBeInTheDocument();
  expect(await screen.findByText("适老化得分")).toBeInTheDocument();

  const requestBody = fetchMock.mock.calls[2][1]?.body as FormData;
  expect(JSON.parse(String(requestBody.get("candidate")))).toEqual(expect.objectContaining({
    id: "candidate-2",
  }));
});

test("starts a fresh analysis from the assessment step", async () => {
  const user = userEvent.setup();
  const fetchMock = vi.fn()
    .mockResolvedValueOnce(detectionResponse())
    .mockResolvedValueOnce({ ok: true, json: async () => assessmentResult });
  vi.stubGlobal("fetch", fetchMock);
  stubPreviewUrl();

  render(<NewAnalysisPage />);
  await user.upload(
    screen.getByLabelText("选择现场照片"),
    new File(["image"], "warning-sign.jpg", { type: "image/jpeg" }),
  );
  await user.click(screen.getByRole("button", { name: "开始识别候选标识" }));
  await user.click(await screen.findByRole("button", { name: /确认目标，开始适老化评估/ }));
  expect(await screen.findByText("适老化得分")).toBeInTheDocument();

  await user.click(screen.getByRole("button", { name: /开始新的分析/ }));

  expect(screen.getByLabelText("选择现场照片")).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "开始识别候选标识" })).toBeDisabled();
  expect(screen.queryByText("适老化得分")).not.toBeInTheDocument();
  expect(screen.queryByRole("heading", { name: "确认候选标识" })).not.toBeInTheDocument();
});

test("shows the real API error instead of faking detection progress", async () => {
  const user = userEvent.setup();
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue({
    ok: false,
    json: async () => ({ error: "云端识别尚未配置，请设置 AI_API_KEY。" }),
  }));

  render(<NewAnalysisPage />);
  await user.upload(
    screen.getByLabelText("选择现场照片"),
    new File(["image"], "warning-sign.jpg", { type: "image/jpeg" }),
  );
  await user.click(screen.getByRole("button", { name: "开始识别候选标识" }));

  expect(await screen.findByRole("alert")).toHaveTextContent("AI_API_KEY");
  expect(screen.queryByRole("heading", { name: "确认候选标识" })).not.toBeInTheDocument();
});
