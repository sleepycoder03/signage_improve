import { render, screen } from "@testing-library/react";
import HomePage from "./page";

test("renders the product dashboard heading", () => {
  render(<HomePage />);
  expect(
    screen.getByRole("heading", { name: "安全标识研究工作台" }),
  ).toBeInTheDocument();
});
