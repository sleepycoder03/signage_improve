import { render, screen } from "@testing-library/react";
import HistoryPage from "./history/page";
import MethodologyPage from "./methodology/page";

test.each([
  [HistoryPage, "历史任务", "功能结构预览"],
  [MethodologyPage, "方法与数据说明", "研究方法说明"],
])("renders an honest route shell", (Page, heading, badge) => {
  render(<Page />);
  expect(screen.getByRole("heading", { name: heading })).toBeInTheDocument();
  expect(screen.getByText(badge)).toBeInTheDocument();
});

test("describes the active cloud-processing boundary", () => {
  render(<MethodologyPage />);

  expect(screen.getByText("照片仅在主动分析时发送")).toBeInTheDocument();
  expect(screen.getByText(/第三方服务的数据留存以其政策为准/)).toBeInTheDocument();
  expect(screen.queryByText("当前第一阶段不会发送照片")).not.toBeInTheDocument();
});
