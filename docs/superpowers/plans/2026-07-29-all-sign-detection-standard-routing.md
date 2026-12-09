# 全类型标识检测与国家标准评分路由 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 在现有新建分析页面中识别所有有效实体标识，并为每个标识独立完成国家标准候选匹配、人工确认、标准文件上传与评分路径判定。

**Architecture:** 保留现有 Next.js 单页流程和第三方 OpenAI 兼容接口。视觉模型只返回标识候选和“可能适用标准”的初判；固定分类、标准目录匹配、上传文件校验和用户确认由确定性代码负责。国家标准与适老化保持双轨，未确认标准时只进入适老化路径。

**Tech Stack:** Next.js 16 App Router、React 19、TypeScript、Zod、OpenAI-compatible API、Vitest、Testing Library、Mammoth、pdf-parse。

---

## 文件结构

### 新建文件

- `apps/web/src/domain/sign-categories.ts`：固定标识分类、中文标签和模型自由文本映射。
- `apps/web/src/domain/standard-matching.ts`：标准目录类型、内置题录、确定性候选匹配和评分路径类型。
- `apps/web/src/domain/standard-matching.test.ts`：标准候选匹配、未匹配和逐标识隔离测试。
- `apps/web/src/domain/standard-upload.ts`：PDF、DOCX、扫描图片的上传策略和结构化解析结果类型。
- `apps/web/src/domain/standard-upload.test.ts`：标准文件类型、大小和空文件校验测试。
- `apps/web/src/server/standard-document-parser.ts`：PDF/DOCX 本地文本提取、图片输入和云端结构化条款提取。
- `apps/web/src/server/standard-document-parser.test.ts`：文本清理、模型 JSON 解析和失败状态测试。
- `apps/web/src/app/api/analysis/standards/parse/route.ts`：标准文件解析 API。
- `apps/web/src/app/api/analysis/standards/parse/route.test.ts`：标准解析 API 的配置、校验和成功响应测试。
- `apps/web/src/components/analysis/standard-basis-panel.tsx`：逐标识标准确认、仅适老化选择和文件上传交互。
- `apps/web/src/components/analysis/standard-basis-panel.test.tsx`：逐标识路径、上传和确认交互测试。
- `apps/web/src/components/analysis/candidate-selection.test.tsx`：候选纳入、焦点切换和类别修正测试。

### 修改文件

- `apps/web/src/domain/sign-detection.ts`：检测结果增加固定分类和标准适用性初判。
- `apps/web/src/domain/sign-detection.test.ts`：覆盖普通导向牌、未知分类和标准初判归一化。
- `apps/web/src/server/openai-sign-detector.ts`：把安全标识专用提示词改为全类型标识提示词。
- `apps/web/src/server/openai-sign-detector.test.ts`：验证导向牌 JSON 可解析且保留。
- `apps/web/src/components/analysis/candidate-selection.tsx`：支持多标识纳入、类别修正和标准初判展示。
- `apps/web/src/components/analysis/new-analysis-page.tsx`：维护候选确认状态并进入评分依据确认步骤。
- `apps/web/src/components/analysis/new-analysis-page.test.tsx`：覆盖普通标识识别、评分依据入口和文案。
- `apps/web/src/components/analysis/upload-dropzone.tsx`：上传说明改为全类型标识。
- `apps/web/src/components/analysis/analysis-stepper.tsx`：在校正后明确评分依据确认含义，不增加新的全局页面。
- `apps/web/src/app/scoring-profiles/page.tsx`：展示“所有标识适老化 + 有依据时国家标准合规”的双轨规则。
- `apps/web/src/app/methodology/page.tsx`：更新云端处理现状和标准确认边界。
- `apps/web/src/app/globals.css`：增加候选编辑和评分依据确认样式，保持现有视觉体系和响应式行为。
- `apps/web/package.json`、`pnpm-lock.yaml`：加入 DOCX/PDF 文本提取依赖。

---

### Task 1: 固定全类型标识分类与检测结果契约

**Files:**
- Create: `apps/web/src/domain/sign-categories.ts`
- Modify: `apps/web/src/domain/sign-detection.ts`
- Test: `apps/web/src/domain/sign-detection.test.ts`

- [ ] **Step 1: 写入普通导向牌和未知分类的失败测试**

```ts
import { normalizeDetectionResult } from "./sign-detection";

test("keeps a wayfinding sign and adds accessibility plus standard eligibility", () => {
  const result = normalizeDetectionResult({
    summary: "检测到洗手间导向牌",
    candidates: [{
      label: "洗手间",
      category: "导向标识",
      confidence: 0.94,
      description: "带方向箭头和男女卫生间图形",
      standardEligibility: "likely",
      standardReason: "包含公共信息图形符号",
      box: { left: 100, top: 100, right: 600, bottom: 500 },
    }],
  });

  expect(result.candidates[0]).toEqual(expect.objectContaining({
    category: "wayfinding",
    assessment: {
      accessibilityEnabled: true,
      standardEligibility: "likely",
      standardReason: "包含公共信息图形符号",
    },
  }));
});

test("maps an unknown model category to other-sign instead of dropping it", () => {
  const result = normalizeDetectionResult({
    summary: "检测到标识",
    candidates: [{
      label: "访客登记",
      category: "自定义告示牌",
      confidence: 0.8,
      description: "独立设置的信息牌",
      standardEligibility: "unknown",
      standardReason: "无法确定适用标准",
      box: { left: 10, top: 10, right: 400, bottom: 400 },
    }],
  });

  expect(result.candidates[0]?.category).toBe("other-sign");
});
```

- [ ] **Step 2: 运行测试并确认因新字段和分类映射缺失而失败**

Run: `pnpm --dir apps/web test --run src/domain/sign-detection.test.ts`

Expected: FAIL，提示 `assessment` 缺失或 category 仍为模型自由文本。

- [ ] **Step 3: 新建固定分类及映射函数**

```ts
export const signCategories = [
  "safety-warning",
  "fire-emergency",
  "traffic-control",
  "wayfinding",
  "room-identification",
  "public-facility",
  "information-notice",
  "commercial-service",
  "other-sign",
] as const;

export type SignCategory = typeof signCategories[number];

export const signCategoryLabels: Record<SignCategory, string> = {
  "safety-warning": "安全／警示",
  "fire-emergency": "消防／应急",
  "traffic-control": "交通／管制",
  wayfinding: "导向／寻路",
  "room-identification": "空间／门牌",
  "public-facility": "公共设施",
  "information-notice": "信息公告",
  "commercial-service": "商业服务",
  "other-sign": "其他有效标识",
};

const aliases: Array<[RegExp, SignCategory]> = [
  [/消防|疏散|应急|安全出口/, "fire-emergency"],
  [/警告|禁止|指令|安全|提示/, "safety-warning"],
  [/交通|停车|限速|管制/, "traffic-control"],
  [/导向|寻路|方向|指路/, "wayfinding"],
  [/门牌|房间|楼层|空间/, "room-identification"],
  [/卫生间|洗手间|电梯|无障碍|设施/, "public-facility"],
  [/公告|通知|信息/, "information-notice"],
  [/商业|服务|营业/, "commercial-service"],
];

export function normalizeSignCategory(value: string): SignCategory {
  if ((signCategories as readonly string[]).includes(value)) return value as SignCategory;
  return aliases.find(([pattern]) => pattern.test(value))?.[1] ?? "other-sign";
}
```

- [ ] **Step 4: 扩展检测 schema 和归一化结果**

```ts
const standardEligibilitySchema = z.enum(["likely", "unlikely", "unknown"]);

export const cloudDetectionSchema = z.object({
  summary: z.string().min(1),
  candidates: z.array(z.object({
    label: z.string().min(1),
    category: z.string().min(1),
    confidence: z.number(),
    description: z.string().min(1),
    standardEligibility: standardEligibilitySchema,
    standardReason: z.string().min(1),
    box: z.object({ left: z.number(), top: z.number(), right: z.number(), bottom: z.number() }),
  })),
});

export interface SignCandidate {
  id: string;
  label: string;
  category: SignCategory;
  confidence: number;
  description: string;
  box: DetectionBox;
  assessment: {
    accessibilityEnabled: true;
    standardEligibility: z.infer<typeof standardEligibilitySchema>;
    standardReason: string;
  };
}
```

在 `normalizeDetectionResult` 的映射中使用 `normalizeSignCategory(candidate.category)`，并始终写入 `accessibilityEnabled: true`。

- [ ] **Step 5: 运行领域测试**

Run: `pnpm --dir apps/web test --run src/domain/sign-detection.test.ts`

Expected: PASS，普通导向牌被保留，未知分类映射为 `other-sign`。

- [ ] **Step 6: 提交本任务**

```bash
git add apps/web/src/domain/sign-categories.ts apps/web/src/domain/sign-detection.ts apps/web/src/domain/sign-detection.test.ts
git commit -m "feat: model all supported sign categories"
```

### Task 2: 将云端识别从安全标识扩展到所有有效标识

**Files:**
- Modify: `apps/web/src/server/openai-sign-detector.ts`
- Test: `apps/web/src/server/openai-sign-detector.test.ts`
- Test: `apps/web/src/app/api/analysis/detect/route.test.ts`

- [ ] **Step 1: 写入导向牌解析失败测试**

```ts
test("parses a non-safety wayfinding sign from a compatible provider", () => {
  const result = parseCloudDetectionText(JSON.stringify({
    summary: "检测到三个导向标识",
    candidates: [{
      label: "北侧巷",
      category: "wayfinding",
      confidence: 0.92,
      description: "白底黑字的方向标识",
      standardEligibility: "unknown",
      standardReason: "文字导向牌是否适用国家标准需要复核",
      box: { left: 80, top: 100, right: 350, bottom: 260 },
    }],
  }));

  expect(result.candidates[0]).toEqual(expect.objectContaining({
    label: "北侧巷",
    category: "wayfinding",
  }));
});
```

- [ ] **Step 2: 运行测试并确认旧 schema 拒绝或缺少评估字段**

Run: `pnpm --dir apps/web test --run src/server/openai-sign-detector.test.ts src/app/api/analysis/detect/route.test.ts`

Expected: FAIL，旧 mock 和旧 JSON 缺少标准适用性字段。

- [ ] **Step 3: 替换检测提示词与 Chat JSON 结构**

```ts
const detectionPrompt = `分析这张现场照片，定位其中所有具有独立载体、明确指引、识别、提示或管理用途的实体标识。

纳入：安全警示、消防应急、交通管制、导向寻路、门牌楼层、卫生间和公共设施、信息公告、商业服务等标识。
排除：大面积广告海报、纯品牌 Logo、没有独立载体的普通环境文字、装饰文字和装饰图案。

要求：
1. 普通导向牌、门牌、楼层牌、卫生间牌不得因不属于安全标识而被排除。
2. category 只能使用 safety-warning、fire-emergency、traffic-control、wayfinding、room-identification、public-facility、information-notice、commercial-service、other-sign。
3. standardEligibility 只能使用 likely、unlikely、unknown；它只是检索建议，不能宣称已经匹配到具体标准。
4. standardReason 简短说明为什么可能适用或不适用国家标准，不得编造标准编号。
5. 候选框使用 0 到 1000 的归一化坐标，并贴合完整标识外边缘。
6. confidence 是 0 到 1，最多返回 8 个候选并按置信度排序。
7. 如果没有可靠候选，返回空 candidates 并说明原因。`;
```

同步更新 `chatJsonInstruction`：

```ts
const chatJsonInstruction = `

只输出合法 JSON：{"summary":"识别摘要","candidates":[{"label":"标识名称","category":"wayfinding","confidence":0.95,"description":"可见特征","standardEligibility":"unknown","standardReason":"适用性说明","box":{"left":0,"top":0,"right":1000,"bottom":1000}}]}`;
```

- [ ] **Step 4: 更新 API route mock，使其符合新契约**

在 `route.test.ts` 的 mock candidate 中加入：

```ts
assessment: {
  accessibilityEnabled: true,
  standardEligibility: "likely",
  standardReason: "消防应急标识通常存在国家标准",
},
```

- [ ] **Step 5: 运行服务端识别测试**

Run: `pnpm --dir apps/web test --run src/server/openai-sign-detector.test.ts src/app/api/analysis/detect/route.test.ts`

Expected: PASS，普通导向牌和安全出口均符合新结构。

- [ ] **Step 6: 提交本任务**

```bash
git add apps/web/src/server/openai-sign-detector.ts apps/web/src/server/openai-sign-detector.test.ts apps/web/src/app/api/analysis/detect/route.test.ts
git commit -m "feat: detect all meaningful sign types"
```

### Task 3: 建立可追溯的国家标准题录与确定性匹配

**Files:**
- Create: `apps/web/src/domain/standard-matching.ts`
- Test: `apps/web/src/domain/standard-matching.test.ts`

- [ ] **Step 1: 写入标准候选、未匹配和日期状态测试**

```ts
import { findStandardReferences, resolveAssessmentRoute } from "./standard-matching";

const candidate = {
  id: "candidate-1",
  label: "安全出口",
  category: "fire-emergency" as const,
  confidence: 0.95,
  description: "绿色安全出口图形标识",
  box: { left: 0.1, top: 0.1, width: 0.4, height: 0.2 },
  assessment: {
    accessibilityEnabled: true as const,
    standardEligibility: "likely" as const,
    standardReason: "消防应急标识",
  },
};

test("returns current official references without auto-confirming them", () => {
  const matches = findStandardReferences(candidate, new Date("2026-07-29T00:00:00+08:00"));
  expect(matches.map((match) => match.code)).toContain("GB 13495.1-2015");
  expect(matches.every((match) => match.confirmedByUser === false)).toBe(true);
});

test("does not activate a future standard before its effective date", () => {
  const matches = findStandardReferences(candidate, new Date("2026-07-29T00:00:00+08:00"));
  expect(matches.find((match) => match.code === "GB 13495.3-2026")?.status).toBe("upcoming");
});

test("routes an unmatched sign to accessibility only", () => {
  expect(resolveAssessmentRoute({ standardMatch: { status: "not-found" } })).toBe("accessibility-only");
});
```

- [ ] **Step 2: 运行测试并确认模块不存在**

Run: `pnpm --dir apps/web test --run src/domain/standard-matching.test.ts`

Expected: FAIL with module not found。

- [ ] **Step 3: 实现标准题录和匹配类型**

```ts
export type StandardCatalogStatus = "current" | "upcoming";

export interface StandardReference {
  id: string;
  code: string;
  name: string;
  effectiveDate: string;
  status: StandardCatalogStatus;
  sourceUrl: string;
  categories: SignCategory[];
  keywords: string[];
  confirmedByUser: false;
}

const catalog = [
  {
    id: "gb-2894-2025",
    code: "GB 2894-2025",
    name: "安全色和安全标志",
    effectiveDate: "2026-03-01",
    sourceUrl: "https://openstd.samr.gov.cn/bzgk/std/newGbInfo?hcno=26CD7C428F2BF6AE971F84D22D7B72BB",
    categories: ["safety-warning"],
    keywords: ["警告", "禁止", "指令", "安全"],
  },
  {
    id: "gb-13495-1-2015",
    code: "GB 13495.1-2015",
    name: "消防安全标志 第1部分：标志",
    effectiveDate: "2015-08-01",
    sourceUrl: "https://openstd.samr.gov.cn/bzgk/std/newGbInfo?hcno=471BAE8D51C63394EA6A0AEA514C2D3C",
    categories: ["fire-emergency"],
    keywords: ["消防", "安全出口", "疏散", "灭火器"],
  },
  {
    id: "gbt-10001-1-2023",
    code: "GB/T 10001.1-2023",
    name: "公共信息图形符号 第1部分：通用符号",
    effectiveDate: "2024-01-01",
    sourceUrl: "https://openstd.samr.gov.cn/bzgk/std/newGbInfo?hcno=9017AD36BDDF54847502415553AD2EFF",
    categories: ["wayfinding", "public-facility"],
    keywords: ["卫生间", "洗手间", "问讯", "图形符号"],
  },
  {
    id: "gb-13495-3-2026",
    code: "GB 13495.3-2026",
    name: "消防安全标志 第3部分：设置要求",
    effectiveDate: "2026-08-01",
    sourceUrl: "https://openstd.samr.gov.cn/bzgk/std/newGbInfo?hcno=E430E8F3B52A6CD5AB7E2DEC00F5C1EE",
    categories: ["fire-emergency"],
    keywords: ["消防", "设置", "安装"],
  },
] satisfies Array<Omit<StandardReference, "status" | "confirmedByUser">>;
```

`findStandardReferences` 先按 category 过滤，再按 `label + description` 的关键词提高排序；它只返回题录候选，不能把 `confirmedByUser` 设为 true。`effectiveDate` 晚于当前日期时标记为 `upcoming`，不能进入正式评分。

- [ ] **Step 4: 实现评分路径状态**

```ts
export interface StandardClause {
  id: string;
  reference: string;
  text: string;
  relevance: string;
  page: number | null;
}

export type StandardMatch =
  | { status: "not-found" }
  | { status: "needs-review"; references: StandardReference[] }
  | { status: "matched"; reference: StandardReference; clauses: StandardClause[]; confirmedByUser: true }
  | { status: "not-applicable"; reason: string };

export type AssessmentRoute = "dual-track" | "accessibility-only" | "needs-review";

export function resolveAssessmentRoute(input: { standardMatch: StandardMatch }): AssessmentRoute {
  if (input.standardMatch.status === "matched") return "dual-track";
  if (input.standardMatch.status === "needs-review") return "needs-review";
  return "accessibility-only";
}
```

- [ ] **Step 5: 运行标准匹配测试**

Run: `pnpm --dir apps/web test --run src/domain/standard-matching.test.ts`

Expected: PASS；2026-07-29 时 `GB 13495.3-2026` 仍为 upcoming，不能自动启用。

- [ ] **Step 6: 提交本任务**

```bash
git add apps/web/src/domain/standard-matching.ts apps/web/src/domain/standard-matching.test.ts
git commit -m "feat: add traceable standard reference matching"
```

### Task 4: 支持候选多选、类别修正和逐标识标准初判

**Files:**
- Modify: `apps/web/src/components/analysis/candidate-selection.tsx`
- Create: `apps/web/src/components/analysis/candidate-selection.test.tsx`
- Modify: `apps/web/src/app/globals.css`

- [ ] **Step 1: 写入候选纳入和类别修改的失败测试**

```tsx
render(
  <CandidateSelection
    imageUrl="blob:preview"
    result={resultWithWayfindingAndWarningSigns}
    focusedId="candidate-1"
    includedIds={["candidate-1", "candidate-2"]}
    onFocus={onFocus}
    onToggleIncluded={onToggleIncluded}
    onCategoryChange={onCategoryChange}
  />,
);

expect(screen.getByText("所有标识均进行适老化评分")).toBeInTheDocument();
await user.selectOptions(screen.getByLabelText("修改 北侧巷 的标识类别"), "room-identification");
expect(onCategoryChange).toHaveBeenCalledWith("candidate-1", "room-identification");
await user.click(screen.getByRole("checkbox", { name: "纳入 南侧巷" }));
expect(onToggleIncluded).toHaveBeenCalledWith("candidate-2");
```

- [ ] **Step 2: 运行测试并确认旧 props 不支持该交互**

Run: `pnpm --dir apps/web test --run src/components/analysis/candidate-selection.test.tsx`

Expected: FAIL，组件没有 `includedIds`、类别下拉框和纳入复选框。

- [ ] **Step 3: 扩展 CandidateSelection props 和候选卡片**

```ts
interface CandidateSelectionProps {
  imageUrl: string;
  result: SignDetectionResult;
  focusedId: string | null;
  includedIds: string[];
  onFocus: (id: string) => void;
  onToggleIncluded: (id: string) => void;
  onCategoryChange: (id: string, category: SignCategory) => void;
}
```

每张候选卡片保留焦点按钮，并增加独立复选框与分类下拉框：

```tsx
<label className="candidate-option__include">
  <input
    type="checkbox"
    checked={includedIds.includes(candidate.id)}
    aria-label={`纳入 ${candidate.label}`}
    onChange={() => onToggleIncluded(candidate.id)}
  />
  纳入评估
</label>
<select
  aria-label={`修改 ${candidate.label} 的标识类别`}
  value={candidate.category}
  onChange={(event) => onCategoryChange(candidate.id, event.target.value as SignCategory)}
>
  {signCategories.map((category) => (
    <option key={category} value={category}>{signCategoryLabels[category]}</option>
  ))}
</select>
```

候选详情中显示“适老化评分：启用”和 `standardReason`，不得显示已经匹配具体标准。

- [ ] **Step 4: 增加与现有视觉一致的响应式样式**

在 `globals.css` 中增加 `.candidate-option__controls`、`.candidate-option__include`、`.candidate-category-select` 和 `.assessment-hint`。所有 grid 子项设置 `min-width: 0`，在 760px 以下改为单列，避免右侧溢出。

- [ ] **Step 5: 运行组件测试**

Run: `pnpm --dir apps/web test --run src/components/analysis/candidate-selection.test.tsx`

Expected: PASS，焦点选择、纳入状态和分类修正互相独立。

- [ ] **Step 6: 提交本任务**

```bash
git add apps/web/src/components/analysis/candidate-selection.tsx apps/web/src/components/analysis/candidate-selection.test.tsx apps/web/src/app/globals.css
git commit -m "feat: confirm and classify each detected sign"
```

### Task 5: 标准文件校验、PDF/DOCX 提取和云端条款解析

**Files:**
- Modify: `apps/web/package.json`
- Modify: `pnpm-lock.yaml`
- Create: `apps/web/src/domain/standard-upload.ts`
- Create: `apps/web/src/domain/standard-upload.test.ts`
- Create: `apps/web/src/server/standard-document-parser.ts`
- Create: `apps/web/src/server/standard-document-parser.test.ts`

- [ ] **Step 1: 安装文档提取依赖**

Run: `pnpm --dir apps/web add mammoth pdf-parse`

Expected: `package.json` 和 `pnpm-lock.yaml` 更新，安装成功且无 peer dependency error。

- [ ] **Step 2: 写入文件策略和结构化 JSON 解析的失败测试**

```ts
test.each([
  ["standard.pdf", "application/pdf"],
  ["standard.docx", "application/vnd.openxmlformats-officedocument.wordprocessingml.document"],
  ["standard.png", "image/png"],
])("accepts supported standard file %s", (name, type) => {
  expect(validateStandardFile(new File(["content"], name, { type }))).toEqual({ ok: true });
});

test("rejects files larger than 20 MB", () => {
  const file = { name: "large.pdf", type: "application/pdf", size: 20_000_001 } as File;
  expect(validateStandardFile(file)).toEqual(expect.objectContaining({ ok: false }));
});

test("parses fenced standard analysis JSON", () => {
  const content = JSON.stringify({
    standardName: "安全色和安全标志",
    standardCode: "GB 2894-2025",
    version: "2025",
    clauses: [{
      id: "clause-1",
      reference: "用户上传文件第 1 条",
      text: "上传文件中的原文片段",
      relevance: "与当前警示标识相关",
      page: 3,
    }],
    warnings: [],
  });
  expect(parseStandardAnalysisText("```json\n" + content + "\n```").standardCode).toBe("GB 2894-2025");
});
```

- [ ] **Step 3: 运行测试并确认模块不存在**

Run: `pnpm --dir apps/web test --run src/domain/standard-upload.test.ts src/server/standard-document-parser.test.ts`

Expected: FAIL with module not found。

- [ ] **Step 4: 实现上传策略和解析结果 schema**

```ts
export const MAX_STANDARD_FILE_SIZE = 20_000_000;
export const standardMimeTypes = [
  "application/pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;

export const standardDocumentDraftSchema = z.object({
  standardName: z.string().min(1),
  standardCode: z.string().min(1),
  version: z.string().min(1),
  clauses: z.array(z.object({
    id: z.string().min(1),
    reference: z.string().min(1),
    text: z.string().min(1),
    relevance: z.string().min(1),
    page: z.number().int().positive().nullable(),
  })).max(12),
  warnings: z.array(z.string()),
});
```

`validateStandardFile` 拒绝空文件、超过 20 MB 和不支持的 MIME type，并返回可直接展示的中文错误。

- [ ] **Step 5: 实现本地文本提取和云端分析**

```ts
async function extractDocumentText(bytes: Uint8Array, mimeType: string): Promise<string> {
  if (mimeType === "application/pdf") {
    const parser = new PDFParse({ data: Buffer.from(bytes) });
    try {
      const result = await parser.getText();
      return result.text.trim();
    } finally {
      await parser.destroy();
    }
  }
  if (mimeType.includes("wordprocessingml.document")) {
    const result = await mammoth.extractRawText({ buffer: Buffer.from(bytes) });
    return result.value.trim();
  }
  throw new Error("Image files must be analyzed as vision input.");
}
```

`analyzeStandardDocument` 接收 `{ bytes, mimeType, fileName, candidate }`：PDF/DOCX 先提取文本并限制输入长度；图片按 data URL 发送给现有兼容模型。提示词要求只提取文件中真实存在的标准名称、编号、版本、相关条款、页码和原文，不允许补写缺失内容。Responses 使用 Zod structured output；Chat Completions 使用严格 JSON 指令和 `parseStandardAnalysisText`。

- [ ] **Step 6: 运行标准解析测试**

Run: `pnpm --dir apps/web test --run src/domain/standard-upload.test.ts src/server/standard-document-parser.test.ts`

Expected: PASS；解析器能清理 fenced JSON，空文本 PDF 返回可恢复错误，图片走视觉输入。

- [ ] **Step 7: 提交本任务**

```bash
git add apps/web/package.json pnpm-lock.yaml apps/web/src/domain/standard-upload.ts apps/web/src/domain/standard-upload.test.ts apps/web/src/server/standard-document-parser.ts apps/web/src/server/standard-document-parser.test.ts
git commit -m "feat: parse uploaded standard documents"
```

### Task 6: 增加标准文件解析 API

**Files:**
- Create: `apps/web/src/app/api/analysis/standards/parse/route.ts`
- Create: `apps/web/src/app/api/analysis/standards/parse/route.test.ts`

- [ ] **Step 1: 写入配置、文件校验和成功响应测试**

```ts
// @vitest-environment node
vi.mock("@/server/standard-document-parser", () => ({ analyzeStandardDocument: vi.fn() }));

test("rejects unsupported standard files", async () => {
  process.env.AI_API_KEY = "test-key";
  const body = new FormData();
  body.set("file", new File(["text"], "standard.txt", { type: "text/plain" }));
  body.set("candidate", JSON.stringify(validCandidate));
  const response = await POST(new Request("http://localhost/api/analysis/standards/parse", { method: "POST", body }));
  expect(response.status).toBe(400);
});

test("returns extracted clauses for the selected sign", async () => {
  process.env.AI_API_KEY = "test-key";
  vi.mocked(analyzeStandardDocument).mockResolvedValue(validStandardDraft);
  const response = await POST(requestWithPdfAndCandidate);
  expect(response.status).toBe(200);
  expect(analyzeStandardDocument).toHaveBeenCalledWith(expect.objectContaining({
    fileName: "standard.pdf",
    candidate: expect.objectContaining({ id: "candidate-1" }),
  }));
});
```

- [ ] **Step 2: 运行测试并确认 route 不存在**

Run: `pnpm --dir apps/web test --run src/app/api/analysis/standards/parse/route.test.ts`

Expected: FAIL with module not found。

- [ ] **Step 3: 实现 Node.js API route**

```ts
export const runtime = "nodejs";

const candidateSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1),
  category: z.enum(signCategories),
  description: z.string().min(1),
});

export async function POST(request: Request) {
  if (!resolveAiProviderConfig()) {
    return NextResponse.json({ error: "标准解析尚未配置云端 AI。" }, { status: 503 });
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json({ error: "无法读取上传内容。" }, { status: 400 });
  }

  const file = formData.get("file");
  const candidateText = formData.get("candidate");
  if (!(file instanceof File) || typeof candidateText !== "string") {
    return NextResponse.json({ error: "请选择标准文件和对应标识。" }, { status: 400 });
  }

  const validation = validateStandardFile(file);
  if (!validation.ok) return NextResponse.json({ error: validation.message }, { status: 400 });

  let candidate: z.infer<typeof candidateSchema>;
  try {
    candidate = candidateSchema.parse(JSON.parse(candidateText));
  } catch {
    return NextResponse.json({ error: "标识信息格式无效。" }, { status: 400 });
  }

  try {
    const draft = await analyzeStandardDocument({
      bytes: new Uint8Array(await file.arrayBuffer()),
      mimeType: file.type,
      fileName: file.name,
      candidate,
    });
    return NextResponse.json(standardDocumentDraftSchema.parse(draft));
  } catch (error) {
    const message = error instanceof Error ? error.message : "标准文件解析失败。";
    const status = /无法提取|没有可读取/.test(message) ? 422 : 502;
    return NextResponse.json({ error: message }, { status });
  }
}
```

服务端日志不得记录文件正文或 API Key。

- [ ] **Step 4: 运行 API 测试**

Run: `pnpm --dir apps/web test --run src/app/api/analysis/standards/parse/route.test.ts`

Expected: PASS，错误状态和成功响应稳定。

- [ ] **Step 5: 提交本任务**

```bash
git add apps/web/src/app/api/analysis/standards/parse/route.ts apps/web/src/app/api/analysis/standards/parse/route.test.ts
git commit -m "feat: add standard document parsing endpoint"
```

### Task 7: 评分前逐标识确认国家标准与上传兜底

**Files:**
- Create: `apps/web/src/components/analysis/standard-basis-panel.tsx`
- Create: `apps/web/src/components/analysis/standard-basis-panel.test.tsx`
- Modify: `apps/web/src/components/analysis/new-analysis-page.tsx`
- Modify: `apps/web/src/components/analysis/new-analysis-page.test.tsx`
- Modify: `apps/web/src/app/globals.css`

- [ ] **Step 1: 写入逐标识评分路径和上传失败测试**

```tsx
render(<StandardBasisPanel candidates={[wayfindingCandidate, warningCandidate]} />);

expect(screen.getByRole("heading", { name: "评分依据确认" })).toBeInTheDocument();
expect(screen.getAllByText("适老化评分已启用")).toHaveLength(2);
expect(screen.getByText("GB 2894-2025")).toBeInTheDocument();
expect(screen.getByText(/未找到可确认的国家标准/)).toBeInTheDocument();

await user.click(screen.getByRole("button", { name: "为 北侧巷 上传国家标准" }));
await user.upload(screen.getByLabelText("上传 北侧巷 的国家标准"), pdfFile);
expect(fetch).toHaveBeenCalledWith("/api/analysis/standards/parse", expect.objectContaining({ method: "POST" }));
```

另写测试：确认某个标准只改变该候选的 route；上传解析失败不影响另一候选；upcoming 标准不能被确认使用。

- [ ] **Step 2: 运行测试并确认组件不存在**

Run: `pnpm --dir apps/web test --run src/components/analysis/standard-basis-panel.test.tsx src/components/analysis/new-analysis-page.test.tsx`

Expected: FAIL with module not found 或页面没有“评分依据确认”。

- [ ] **Step 3: 实现 StandardBasisPanel 的逐标识状态**

```ts
interface CandidateBasisState {
  route: "accessibility-only" | "needs-review" | "dual-track";
  selectedReferenceId: string | null;
  uploadedDraft: StandardDocumentDraft | null;
  uploadStatus: "idle" | "uploading" | "success" | "error";
  error: string | null;
}
```

组件初始化时为每个候选调用 `findStandardReferences`。匹配到题录时显示“候选参考，需确认”，未匹配时显示“未找到可确认的国家标准”，并同时提供：

```tsx
<button type="button" onClick={() => chooseAccessibilityOnly(candidate.id)}>
  仅进行适老化评分
</button>
<label>
  上传国家标准
  <input
    type="file"
    accept="application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,image/jpeg,image/png,image/webp"
    aria-label={`上传 ${candidate.label} 的国家标准`}
    onChange={(event) => uploadStandard(candidate, event.target.files?.[0])}
  />
</label>
```

解析成功后展示标准名称、编号、版本、相关条款、页码和 warnings。只有用户点击“确认这些条款并用于评分”后，route 才变为 `dual-track`。

- [ ] **Step 4: 在 NewAnalysisPage 中维护可编辑候选和纳入集合**

```ts
const [confirmedCandidates, setConfirmedCandidates] = useState<SignCandidate[]>([]);
const [includedCandidateIds, setIncludedCandidateIds] = useState<string[]>([]);
const [showStandardBasis, setShowStandardBasis] = useState(false);
```

识别成功后默认纳入全部候选。修改类别时替换对应 candidate，并关闭旧的评分依据状态，保证旧标准匹配失效。候选区下方增加按钮：

```tsx
<button
  type="button"
  disabled={includedCandidateIds.length === 0}
  onClick={() => setShowStandardBasis(true)}
>
  确认候选并判定评分依据
</button>
```

`StandardBasisPanel` 只接收被纳入的候选。每个标识独立处理，不使用单一全局标准状态。

- [ ] **Step 5: 更新页面文案和响应式样式**

加载文案改为：“正在识别导向、门牌、设施、信息、安全和警示等标识，请稍候。”空状态改为“未检测到可靠标识”。评分依据卡片在桌面端可双列，在窄屏改为单列；标准名称和文件名允许换行，页面不得横向溢出。

- [ ] **Step 6: 运行分析流程组件测试**

Run: `pnpm --dir apps/web test --run src/components/analysis/candidate-selection.test.tsx src/components/analysis/standard-basis-panel.test.tsx src/components/analysis/new-analysis-page.test.tsx`

Expected: PASS，普通标识进入候选、多个标识独立路由、上传失败隔离。

- [ ] **Step 7: 提交本任务**

```bash
git add apps/web/src/components/analysis/standard-basis-panel.tsx apps/web/src/components/analysis/standard-basis-panel.test.tsx apps/web/src/components/analysis/new-analysis-page.tsx apps/web/src/components/analysis/new-analysis-page.test.tsx apps/web/src/app/globals.css
git commit -m "feat: confirm scoring basis for each sign"
```

### Task 8: 更新上传、评分体系和方法说明

**Files:**
- Modify: `apps/web/src/components/analysis/upload-dropzone.tsx`
- Modify: `apps/web/src/components/analysis/analysis-stepper.tsx`
- Modify: `apps/web/src/app/scoring-profiles/page.tsx`
- Modify: `apps/web/src/app/methodology/page.tsx`
- Modify: `apps/web/src/app/routes.test.tsx`

- [ ] **Step 1: 写入双轨说明和全类型上传文案测试**

```tsx
expect(screen.getByText(/导向、门牌、设施、信息、安全和警示/)).toBeInTheDocument();
expect(screen.getByText("所有标识适用")).toBeInTheDocument();
expect(screen.getByText("国家标准合规核查")).toBeInTheDocument();
expect(screen.getByText(/未匹配到标准不等于不合规/)).toBeInTheDocument();
```

- [ ] **Step 2: 运行路由和页面测试并确认旧文案失败**

Run: `pnpm --dir apps/web test --run src/app/routes.test.tsx src/components/analysis/new-analysis-page.test.tsx`

Expected: FAIL，页面仍写“一个或多个安全标识”且评分页只有适老化占位。

- [ ] **Step 3: 更新现有页面而不重做布局**

上传区文案改为：“请上传包含一个或多个有效标识的原始环境照片，支持导向、门牌、设施、信息、安全和警示等类型。”

评分体系页沿用现有 `foundation-card`，新增两张轨道卡片：

```tsx
<section className="foundation-card">
  <span>所有标识适用</span>
  <h2>适老化评分</h2>
  <p>视觉辨识、文字可读、信息简洁等维度输出百分制。</p>
</section>
<section className="foundation-card">
  <span>有已确认依据时启用</span>
  <h2>国家标准合规核查</h2>
  <p>输出符合、不符合、证据不足或不适用，不与适老化分数合并。</p>
</section>
```

方法页删除“当前第一阶段不会发送照片”的过期描述，改为说明照片和用户上传标准会发送给服务端配置的模型，密钥仅保存在服务端；加入“未匹配到标准不等于不合规”。

- [ ] **Step 4: 运行页面测试**

Run: `pnpm --dir apps/web test --run src/app/routes.test.tsx src/components/analysis/new-analysis-page.test.tsx`

Expected: PASS，旧安全标识限定文案不存在。

- [ ] **Step 5: 提交本任务**

```bash
git add apps/web/src/components/analysis/upload-dropzone.tsx apps/web/src/components/analysis/analysis-stepper.tsx apps/web/src/app/scoring-profiles/page.tsx apps/web/src/app/methodology/page.tsx apps/web/src/app/routes.test.tsx
git commit -m "feat: explain dual-track scoring across the site"
```

### Task 9: 全量验证和浏览器验收

**Files:**
- Modify only if verification exposes a defect in the files above.

- [ ] **Step 1: 运行全部单元和组件测试**

Run: `pnpm --dir apps/web test --run`

Expected: 所有测试通过，无未处理 Promise、React act warning 或 console error。

- [ ] **Step 2: 运行类型检查和代码检查**

Run: `pnpm --dir apps/web typecheck && pnpm --dir apps/web lint`

Expected: 两条命令均以 exit code 0 结束。

- [ ] **Step 3: 运行生产构建和 diff 检查**

Run: `pnpm --dir apps/web build && git diff --check`

Expected: Next.js production build 成功，`git diff --check` 无输出。

- [ ] **Step 4: 使用用户提供的普通导向标识截图进行真实识别**

在 `http://localhost:3000/analysis/new` 上传：

`/var/folders/6y/9sr7bwn511b_bqbffyc75t580000gn/T/codex-clipboard-bb58a916-86c7-4607-9306-aaf1a7f5b3c5.png`

Expected:

- “北侧巷”“南侧巷”“洗手间”等有效标识至少有一个进入候选，不再因非安全类别被全部过滤；
- 候选卡片显示固定分类和适老化启用状态；
- 点击“确认候选并判定评分依据”后，每个候选显示独立标准状态；
- 未匹配候选可选择仅适老化或上传 PDF、DOCX、扫描图片；
- 页面在 830×833 和 1280×800 视口无横向溢出。

- [ ] **Step 5: 检查浏览器控制台和网络请求**

Expected: 检测与标准解析请求返回预期状态；控制台无 hydration error；API Key 不出现在页面、响应或日志中。

- [ ] **Step 6: 提交验证中必要的修复**

```bash
git add apps/web
git commit -m "fix: complete all-sign analysis verification"
```

仅在验证确实产生代码修复时执行该提交；没有修复时跳过。

---

## 实施说明

- 内置标准目录只保存官方题录、适用类别、关键词和生效日期，不复制受版权保护的完整条文。
- 2026-07-29 时，`GB 2894-2025` 已于 2026-03-01 实施；`GB 13495.3-2026` 将于 2026-08-01 实施，因此后者只能显示为“即将实施”，不能作为当前正式评分依据。
- 内置题录匹配仍需用户确认；用户上传的标准必须完成结构提取和条款确认后才能进入双轨评分。
- 本计划实现评分路径和评分依据确认，不虚构尚未存在的完整评分引擎；现有项目后续的正式评分步骤消费本计划输出的 `AssessmentRoute` 和已确认条款。
