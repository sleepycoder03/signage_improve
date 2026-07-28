import { render, screen } from "@testing-library/react";
import { dashboardFixture } from "@/domain/dashboard";
import { DashboardPage } from "./dashboard-page";

test("renders current versions, primary action, and recent research tasks", () => {
  render(<DashboardPage data={dashboardFixture} />);

  expect(screen.getByText("适老化指南 v1.2")).toBeInTheDocument();
  expect(screen.getByText("GB 安全标识规则包 2026.07")).toBeInTheDocument();
  expect(screen.getByRole("link", { name: /新建标识分析/ })).toHaveAttribute(
    "href",
    "/analysis/new",
  );
  expect(screen.getByText("养老机构东侧走廊")).toBeInTheDocument();
  expect(screen.getByText("72")).toBeInTheDocument();
});
