import { render, screen } from "@testing-library/react";
import HomePage from "./page";

test("renders the product dashboard heading", () => {
  render(<HomePage />);
  expect(
    screen.getByRole("heading", { name: "标识适老化研究" }),
  ).toBeInTheDocument();
});

test("places the 标识优化 section before the 标识收集 section", () => {
  render(<HomePage />);

  const optimization = screen.getByRole("heading", { name: "标识优化" }).closest("section");
  const collection = screen.getByRole("heading", { name: "标识收集" }).closest("section");

  expect(optimization?.nextElementSibling).toBe(collection);
});

test("does not render the legacy task overview on the home page", () => {
  render(<HomePage />);

  expect(screen.queryByText("研究记录")).not.toBeInTheDocument();
  expect(screen.getByRole("link", { name: /新建标识分析/ })).toHaveAttribute(
    "href",
    "/analysis/new",
  );
});
