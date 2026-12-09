import { canTransition, getTaskStatusMeta } from "./analysis-task";

test("allows the happy-path transition from draft to uploaded", () => {
  expect(canTransition("draft", "uploaded")).toBe(true);
});

test("rejects skipping from uploaded directly to evaluated", () => {
  expect(canTransition("uploaded", "evaluated")).toBe(false);
});

test("describes failed tasks as retryable attention items", () => {
  expect(getTaskStatusMeta("failed")).toMatchObject({
    label: "处理失败",
    tone: "danger",
  });
});
