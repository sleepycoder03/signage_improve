import { render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { assessmentDimensions } from "@/domain/accessibility-assessment";
import ScoringProfilesPage from "./page";

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-07-31T12:00:00+08:00"));
});

afterEach(() => {
  vi.useRealTimers();
});

test("renders the complete accessibility scoring rubric", () => {
  render(<ScoringProfilesPage />);

  expect(screen.getByRole("heading", { name: "适老化评分准则" })).toBeInTheDocument();
  expect(assessmentDimensions.reduce((total, dimension) => total + dimension.maxScore, 0)).toBe(100);

  for (const dimension of assessmentDimensions) {
    expect(screen.getByRole("heading", { name: dimension.label })).toBeInTheDocument();
    expect(screen.getAllByText(`${dimension.maxScore} 分`).length).toBeGreaterThan(0);
  }

  for (const grade of ["优秀", "良好", "合格", "需改进", "不适老"]) {
    expect(screen.getByText(grade)).toBeInTheDocument();
  }
});

test("renders national standards as a non-scoring noncompliance review", () => {
  render(<ScoringProfilesPage />);

  expect(screen.getByRole("heading", { name: "国家标准核验准则" })).toBeInTheDocument();
  expect(screen.getByText("国家标准不计分，仅列出不符合项")).toBeInTheDocument();
  expect(screen.getByText("安全警示标识")).toBeInTheDocument();
  expect(screen.getByText("消防应急标识")).toBeInTheDocument();
  expect(screen.getByText("其他标识仅进行适老化评分")).toBeInTheDocument();

  expect(screen.getByText("GB 2894-2025")).toBeInTheDocument();
  expect(screen.getByText("GB 13495.1-2015")).toBeInTheDocument();
  expect(screen.getByText("GB 13495.3-2026")).toBeInTheDocument();
  expect(screen.getByText("2026-08-01 起实施")).toBeInTheDocument();
  expect(screen.getAllByText("现行")).toHaveLength(2);
  expect(screen.getByText("待生效")).toBeInTheDocument();
});

test("removes the first-stage placeholder copy", () => {
  render(<ScoringProfilesPage />);

  expect(screen.queryByText("第一阶段 · 结构预览")).not.toBeInTheDocument();
  expect(screen.queryByText("指南解析流程")).not.toBeInTheDocument();
  expect(screen.queryByText(/下一阶段将接入/)).not.toBeInTheDocument();
});
