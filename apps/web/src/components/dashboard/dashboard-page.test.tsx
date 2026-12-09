import { render, screen } from "@testing-library/react";
import { DashboardPage } from "./dashboard-page";

const categoryNames = [
  "道路标志",
  "警示标志",
  "生活标志",
  "环境监测",
  "救护标志",
  "火警标志",
  "设施标志",
];

test("shows the two home sections and the create-analysis action", () => {
  render(<DashboardPage />);

  expect(screen.getByRole("heading", { name: "标识适老化研究" })).toBeInTheDocument();
  expect(screen.getByRole("heading", { name: "标识优化" })).toBeInTheDocument();
  expect(screen.getByRole("heading", { name: "标识收集" })).toBeInTheDocument();
  expect(screen.getByRole("link", { name: /新建标识分析/ })).toHaveAttribute(
    "href",
    "/analysis/new",
  );
});

test("lists the optimization parts and the seven sign categories", () => {
  render(<DashboardPage />);

  expect(screen.getByText("适老化评价")).toBeInTheDocument();
  expect(screen.getByText("GB 标识准则")).toBeInTheDocument();

  for (const name of categoryNames) {
    expect(screen.getByText(name)).toBeInTheDocument();
  }
});
