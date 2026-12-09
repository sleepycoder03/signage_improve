import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import type { SignDetectionResult } from "@/domain/sign-detection";
import { CandidateSelection } from "./candidate-selection";

const sensitiveStandardCode = "GB/T 10001.1-2023";
type InteractiveCandidateSelectionProps = Extract<
  React.ComponentProps<typeof CandidateSelection>,
  { includedIds: string[] }
>;

const result = {
  summary: "检测到两个导向标识",
  candidates: [
    {
      id: "candidate-1",
      label: "北侧巷",
      category: "wayfinding",
      confidence: 0.91,
      description: "带右向箭头的北侧巷导向牌",
      box: { left: 0.1, top: 0.12, width: 0.35, height: 0.2 },
      assessment: {
        accessibilityEnabled: true,
        standardEligibility: "unknown",
        standardReason: "普通导向牌需要结合设置场景判断适用标准。",
      },
      matchedStandard: {
        code: sensitiveStandardCode,
        name: "公共信息图形符号 第1部分：通用符号",
      },
    },
    {
      id: "candidate-2",
      label: "南侧巷",
      category: "room-identification",
      confidence: 0.83,
      description: "南侧巷空间识别牌",
      box: { left: 0.55, top: 0.48, width: 0.3, height: 0.18 },
      assessment: {
        accessibilityEnabled: true,
        standardEligibility: "unlikely",
        standardReason: "空间名称标识仍需进行适老化评分。",
      },
      matchedStandard: {
        code: "GB 2894-2025",
        name: "安全色和安全标志",
      },
    },
  ],
} satisfies SignDetectionResult & {
  candidates: Array<SignDetectionResult["candidates"][number] & {
    matchedStandard: { code: string; name: string };
  }>;
};

function renderSelection(overrides: Partial<InteractiveCandidateSelectionProps> = {}) {
  const props: InteractiveCandidateSelectionProps = {
    imageUrl: "blob:sign-preview",
    result,
    focusedId: "candidate-1",
    includedIds: ["candidate-2"],
    onFocus: vi.fn(),
    onToggleIncluded: vi.fn(),
    onCategoryChange: vi.fn(),
    ...overrides,
  };

  render(<CandidateSelection {...props} />);
  return props;
}

test("shows accessibility-only scoring for a non-safety candidate", () => {
  renderSelection();

  expect(screen.getByText("所有标识均进行适老化评分")).toBeInTheDocument();
  expect(screen.getByText("评分路径：仅适老化评分")).toBeInTheDocument();
  expect(screen.getByText("该类别不使用国家标准评分。")).toBeInTheDocument();
  expect(screen.queryByText("普通导向牌需要结合设置场景判断适用标准。")).not.toBeInTheDocument();
  expect(screen.queryByText(sensitiveStandardCode)).not.toBeInTheDocument();
  expect(screen.queryByText("公共信息图形符号 第1部分：通用符号")).not.toBeInTheDocument();
});

test("shows national-standard matching plus accessibility scoring for safety candidates", () => {
  renderSelection({
    result: {
      summary: "检测到一个安全警示标识",
      candidates: [{
        ...result.candidates[0],
        label: "小心地滑",
        category: "safety-warning",
        assessment: {
          accessibilityEnabled: true,
          standardEligibility: "likely",
          standardReason: "安全警示标识需要核验适用标准。",
        },
      }],
    },
  });

  expect(screen.getByText("评分路径：国家标准匹配 + 适老化评分")).toBeInTheDocument();
  expect(screen.getByText("将核验系统内置的适用国家标准；未匹配到时仅进行适老化评分。")).toBeInTheDocument();
});

test("lets each candidate change category and inclusion without changing focus", async () => {
  const user = userEvent.setup();
  const onFocus = vi.fn();
  const onToggleIncluded = vi.fn();
  const onCategoryChange = vi.fn();
  renderSelection({ onFocus, onToggleIncluded, onCategoryChange });

  const northInclude = screen.getByRole("checkbox", { name: "纳入 北侧巷" });
  const southInclude = screen.getByRole("checkbox", { name: "纳入 南侧巷" });
  expect(northInclude).not.toBeChecked();
  expect(southInclude).toBeChecked();

  await user.selectOptions(
    screen.getByRole("combobox", { name: "修改 北侧巷 的标识类别" }),
    "room-identification",
  );
  expect(onCategoryChange).toHaveBeenCalledWith("candidate-1", "room-identification");
  expect(onFocus).not.toHaveBeenCalled();

  await user.click(southInclude);
  expect(onToggleIncluded).toHaveBeenCalledWith("candidate-2");
  expect(onFocus).not.toHaveBeenCalled();
});

test("focuses candidates independently from the image box or candidate card", async () => {
  const user = userEvent.setup();
  const onFocus = vi.fn();
  renderSelection({ onFocus });

  await user.click(screen.getByRole("button", { name: "聚焦 南侧巷" }));
  await user.click(screen.getByRole("button", { name: "选择图中候选 1" }));

  expect(onFocus).toHaveBeenNthCalledWith(1, "candidate-2");
  expect(onFocus).toHaveBeenNthCalledWith(2, "candidate-1");
});

test("updates pressed state, preview title, and assessment reason when controlled focus changes", async () => {
  const user = userEvent.setup();

  function ControlledSelection() {
    const [focusedId, setFocusedId] = useState<string | null>("candidate-1");

    return (
      <CandidateSelection
        imageUrl="blob:controlled-preview"
        result={result}
        focusedId={focusedId}
        includedIds={[]}
        onFocus={setFocusedId}
        onToggleIncluded={vi.fn()}
        onCategoryChange={vi.fn()}
      />
    );
  }

  render(<ControlledSelection />);

  expect(screen.getByRole("button", { name: "聚焦 北侧巷" })).toHaveAttribute("aria-pressed", "true");
  expect(screen.getByRole("button", { name: "聚焦 南侧巷" })).toHaveAttribute("aria-pressed", "false");
  expect(screen.getByText("评分路径：仅适老化评分")).toBeInTheDocument();
  expect(screen.getByText("该类别不使用国家标准评分。")).toBeInTheDocument();

  await user.click(screen.getByRole("button", { name: "聚焦 南侧巷" }));

  expect(screen.getByRole("button", { name: "聚焦 北侧巷" })).toHaveAttribute("aria-pressed", "false");
  expect(screen.getByRole("button", { name: "聚焦 南侧巷" })).toHaveAttribute("aria-pressed", "true");
  const previewCard = screen.getByRole("img", { name: "南侧巷提取预览" }).closest(".candidate-preview-card");
  expect(previewCard).not.toBeNull();
  expect(within(previewCard as HTMLElement).getByText("南侧巷")).toBeInTheDocument();
  expect(screen.getByText("评分路径：仅适老化评分")).toBeInTheDocument();
  expect(screen.getByText("该类别不使用国家标准评分。")).toBeInTheDocument();
});

test("keeps the empty candidate state", () => {
  renderSelection({
    result: { summary: "没有可确认的标识", candidates: [] },
    focusedId: null,
    includedIds: [],
  });

  expect(screen.getByRole("heading", { name: "未检测到可靠候选" })).toBeInTheDocument();
  expect(screen.getByText("没有可确认的标识")).toBeInTheDocument();
  expect(screen.getByText(/请换一张更清晰的照片重试/)).toBeInTheDocument();
});

test("keeps the temporary legacy focus-only mode compatible with pre-assessment results", async () => {
  const user = userEvent.setup();
  const onSelect = vi.fn();
  const legacyResult = {
    summary: "旧版识别结果",
    candidates: [{
      id: "candidate-legacy",
      label: "旧版标识",
      category: "wayfinding",
      confidence: 0.8,
      description: "旧版候选尚未携带评估字段",
      box: { left: 0.1, top: 0.1, width: 0.4, height: 0.2 },
    }],
  } as unknown as SignDetectionResult;

  render(
    <CandidateSelection
      imageUrl="blob:legacy-preview"
      result={legacyResult}
      selectedId="candidate-legacy"
      onSelect={onSelect}
    />,
  );

  await user.click(screen.getByRole("button", { name: "聚焦 旧版标识" }));
  expect(onSelect).toHaveBeenCalledWith("candidate-legacy");
  expect(screen.queryByRole("checkbox")).not.toBeInTheDocument();
  expect(screen.queryByRole("combobox")).not.toBeInTheDocument();
});

test("treats an undefined onFocus spread onto legacy props as legacy mode", async () => {
  const user = userEvent.setup();
  const onSelect = vi.fn();
  const legacyPropsWithUndefinedFocus = {
    imageUrl: "blob:legacy-spread-preview",
    result,
    selectedId: "candidate-1",
    onSelect,
    onFocus: undefined,
  };

  render(<CandidateSelection {...legacyPropsWithUndefinedFocus} />);

  expect(screen.queryByRole("checkbox")).not.toBeInTheDocument();
  expect(screen.queryByRole("combobox")).not.toBeInTheDocument();
  await user.click(screen.getByRole("button", { name: "聚焦 南侧巷" }));
  expect(onSelect).toHaveBeenCalledWith("candidate-2");
});

test("keeps the complete interactive and legacy APIs mutually exclusive", () => {
  const mixedProps = {
    imageUrl: "blob:mixed-preview",
    result,
    focusedId: "candidate-1",
    includedIds: ["candidate-1"],
    onFocus: vi.fn(),
    onToggleIncluded: vi.fn(),
    onCategoryChange: vi.fn(),
    selectedId: "candidate-2",
    onSelect: vi.fn(),
  };

  // @ts-expect-error Complete interactive and legacy callbacks cannot be supplied together.
  const invalidProps: React.ComponentProps<typeof CandidateSelection> = mixedProps;
  expect(invalidProps).toBe(mixedProps);
});
