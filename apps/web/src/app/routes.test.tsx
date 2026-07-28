import { render, screen } from "@testing-library/react";
import ScoringProfilesPage from "./scoring-profiles/page";
import HistoryPage from "./history/page";
import MethodologyPage from "./methodology/page";

test.each([
  [ScoringProfilesPage, "评分体系"],
  [HistoryPage, "历史任务"],
  [MethodologyPage, "方法与数据说明"],
])("renders an honest first-stage route shell", (Page, heading) => {
  render(<Page />);
  expect(screen.getByRole("heading", { name: heading })).toBeInTheDocument();
  expect(screen.getByText("第一阶段 · 结构预览")).toBeInTheDocument();
});
