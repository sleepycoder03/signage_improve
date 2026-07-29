import { render, screen } from "@testing-library/react";
import HomePage from "./page";

test("renders the product dashboard heading", () => {
  render(<HomePage />);
  expect(
    screen.getByRole("heading", { name: "安全标识研究工作台" }),
  ).toBeInTheDocument();
});

test("places the text-only research workflow directly below the baseline", () => {
  const { container } = render(<HomePage />);
  const baseline = screen.getByRole("heading", { name: "本次评估将使用" }).closest("section");
  const workflow = screen.getByRole("heading", { name: "每一步都保留证据" }).closest("section");

  expect(baseline?.nextElementSibling).toBe(workflow);
  expect(workflow).toHaveTextContent("上传现场照片");
  expect(workflow).toHaveTextContent("优化与报告");
  expect(container.querySelector(".workflow-card__visual")).not.toBeInTheDocument();
});

test("does not render the task overview metrics on the home page", () => {
  render(<HomePage />);

  expect(screen.queryByLabelText("任务概览")).not.toBeInTheDocument();
  expect(screen.queryByText("平均适老化得分")).not.toBeInTheDocument();
  expect(screen.getByRole("heading", { name: "研究记录" })).toBeInTheDocument();
});
