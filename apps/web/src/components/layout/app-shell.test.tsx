import { render, screen } from "@testing-library/react";
import { AppShell } from "./app-shell";

test("renders the primary navigation and current rule versions", () => {
  render(<AppShell pathname="/">内容</AppShell>);

  expect(screen.getByRole("navigation", { name: "主导航" })).toBeInTheDocument();
  expect(screen.getByRole("link", { name: /首页/ })).toHaveAttribute(
    "aria-current",
    "page",
  );
  expect(screen.getByText("适老化指南 v1.2")).toBeInTheDocument();
  expect(screen.getByText("内容")).toBeInTheDocument();
});


test("uses the server-provided cloud configuration state", () => {
  render(<AppShell pathname="/" cloudConfigured>内容</AppShell>);

  expect(screen.getByText("云端能力已配置")).toBeInTheDocument();
  expect(screen.queryByText("云端能力待配置")).not.toBeInTheDocument();
});
