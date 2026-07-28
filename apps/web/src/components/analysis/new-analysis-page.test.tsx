import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { NewAnalysisPage } from "./new-analysis-page";

test("shows the full analysis journey and keeps detection disabled before selection", () => {
  render(<NewAnalysisPage />);

  for (const label of ["上传照片", "选择目标", "校正图像", "执行评估", "优化报告"]) {
    expect(screen.getByText(label)).toBeInTheDocument();
  }
  expect(screen.getByLabelText("选择现场照片")).toBeInTheDocument();
  expect(screen.getByText(/JPG、PNG、WebP/)).toBeInTheDocument();
  expect(screen.getByText(/云端模型/)).toBeInTheDocument();
  expect(screen.getByText(/避免严重反光/)).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "开始识别候选标识" })).toBeDisabled();
});

test("accepts a valid image and enables the next action", async () => {
  const user = userEvent.setup();
  render(<NewAnalysisPage />);
  const file = new File(["image"], "corridor-sign.jpg", { type: "image/jpeg" });

  await user.upload(screen.getByLabelText("选择现场照片"), file);

  expect(screen.getByText("corridor-sign.jpg")).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "开始识别候选标识" })).toBeEnabled();
});
