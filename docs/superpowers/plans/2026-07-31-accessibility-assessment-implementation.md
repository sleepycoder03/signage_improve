# Selected Sign Accessibility Assessment Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a cloud-powered, explainable 100-point accessibility assessment for the single sign candidate currently selected by the user.

**Architecture:** Keep detection and assessment as separate API calls. A domain module owns the fixed rubric, validation, server-computed total, and grade; a cloud adapter reuses the existing OpenAI-compatible provider config; the existing analysis page sends the original image plus selected candidate metadata and renders the normalized result without persisting the image.

**Tech Stack:** Next.js 16 App Router, React 19, TypeScript, Zod 4, OpenAI-compatible SDK, Vitest, Testing Library, CSS.

---

## File Structure

- Create `apps/web/src/domain/accessibility-assessment.ts`: rubric definitions, request/result schemas, normalization, total and grade mapping.
- Create `apps/web/src/domain/accessibility-assessment.test.ts`: domain validation and calculation tests.
- Create `apps/web/src/server/openai-accessibility-assessor.ts`: Responses and Chat Completions cloud adapter.
- Create `apps/web/src/server/openai-accessibility-assessor.test.ts`: provider request and parsing tests.
- Create `apps/web/src/app/api/analysis/assess/route.ts`: multipart request validation and assessment endpoint.
- Create `apps/web/src/app/api/analysis/assess/route.test.ts`: endpoint configuration, validation, success and failure tests.
- Create `apps/web/src/components/analysis/accessibility-assessment-result.tsx`: presentational score result component.
- Modify `apps/web/src/components/analysis/new-analysis-page.tsx`: assessment state, API call, invalidation and result flow.
- Modify `apps/web/src/components/analysis/new-analysis-page.test.tsx`: user-flow coverage.
- Modify `apps/web/src/app/globals.css`: assessment action/result responsive styles.

### Task 1: Define and validate the fixed assessment rubric

**Files:**
- Create: `apps/web/src/domain/accessibility-assessment.ts`
- Create: `apps/web/src/domain/accessibility-assessment.test.ts`

- [ ] **Step 1: Write failing domain tests**

```ts
import { expect, test } from "vitest";
import {
  normalizeAccessibilityAssessment,
  parseAssessmentCandidate,
} from "./accessibility-assessment";

const cloudResult = {
  summary: "整体清晰，但文字偏小。",
  strengths: ["图形含义明确"],
  issues: ["远距离文字不易识别"],
  limitations: ["无法从单张照片确定实际字号"],
  dimensions: {
    visualContrast: { score: 22, evidence: "标识与墙面区分明显", recommendation: "保持当前高对比配色" },
    textReadability: { score: 18, evidence: "文字可见但相对偏小", recommendation: "增大主要文字" },
    semanticClarity: { score: 17, evidence: "箭头方向明确", recommendation: "补充目的地文字" },
    informationSimplicity: { score: 13, evidence: "信息层级较少", recommendation: "删除次要装饰" },
    environmentVisibility: { score: 12, evidence: "安装位置可见", recommendation: "减少附近背景干扰" },
  },
};

test("computes the total and grade on the server", () => {
  const result = normalizeAccessibilityAssessment("candidate-1", cloudResult);
  expect(result.overallScore).toBe(82);
  expect(result.grade).toBe("良好");
  expect(result.dimensions.map(({ maxScore }) => maxScore)).toEqual([25, 25, 20, 15, 15]);
});

test("rejects a score above its dimension maximum", () => {
  expect(() => normalizeAccessibilityAssessment("candidate-1", {
    ...cloudResult,
    dimensions: { ...cloudResult.dimensions, semanticClarity: { ...cloudResult.dimensions.semanticClarity, score: 21 } },
  })).toThrow();
});

test("validates a normalized candidate box", () => {
  expect(parseAssessmentCandidate(JSON.stringify({
    id: "candidate-1",
    label: "安全出口",
    category: "fire-emergency",
    description: "绿色出口标识",
    box: { left: 0.1, top: 0.2, width: 0.4, height: 0.3 },
  }))).toEqual(expect.objectContaining({ id: "candidate-1" }));
});
```

- [ ] **Step 2: Run the domain test and verify RED**

Run: `pnpm --dir apps/web test --run src/domain/accessibility-assessment.test.ts`

Expected: FAIL because `./accessibility-assessment` does not exist.

- [ ] **Step 3: Implement the rubric and normalized result**

```ts
export const assessmentDimensions = [
  { key: "visual-contrast", cloudKey: "visualContrast", label: "视觉辨识与对比度", maxScore: 25 },
  { key: "text-readability", cloudKey: "textReadability", label: "文字可读性", maxScore: 25 },
  { key: "semantic-clarity", cloudKey: "semanticClarity", label: "图形与语义清晰度", maxScore: 20 },
  { key: "information-simplicity", cloudKey: "informationSimplicity", label: "信息简洁性", maxScore: 15 },
  { key: "environment-visibility", cloudKey: "environmentVisibility", label: "布置位置与环境可见性", maxScore: 15 },
] as const;

export function assessmentGrade(score: number) {
  if (score >= 90) return "优秀" as const;
  if (score >= 80) return "良好" as const;
  if (score >= 70) return "合格" as const;
  if (score >= 60) return "需改进" as const;
  return "不适老" as const;
}

export function normalizeAccessibilityAssessment(candidateId: string, input: unknown): AccessibilityAssessmentResult {
  const parsed = cloudAccessibilityAssessmentSchema.parse(input);
  const dimensions = assessmentDimensions.map((definition) => ({
    key: definition.key,
    label: definition.label,
    maxScore: definition.maxScore,
    ...parsed.dimensions[definition.cloudKey],
  }));
  const overallScore = dimensions.reduce((total, dimension) => total + dimension.score, 0);
  return { candidateId, overallScore, grade: assessmentGrade(overallScore), summary: parsed.summary,
    strengths: parsed.strengths, issues: parsed.issues, limitations: parsed.limitations, dimensions };
}
```

Use Zod integer ranges for every fixed score field and a candidate schema that enforces `left/top/width/height` in 0–1 and `left + width <= 1`, `top + height <= 1`.

- [ ] **Step 4: Run the domain test and verify GREEN**

Run: `pnpm --dir apps/web test --run src/domain/accessibility-assessment.test.ts`

Expected: all domain assessment tests pass.

- [ ] **Step 5: Commit the domain layer**

```bash
git add apps/web/src/domain/accessibility-assessment.ts apps/web/src/domain/accessibility-assessment.test.ts
git commit -m "feat: define accessibility assessment rubric"
```

### Task 2: Add the OpenAI-compatible visual assessment adapter

**Files:**
- Create: `apps/web/src/server/openai-accessibility-assessor.ts`
- Create: `apps/web/src/server/openai-accessibility-assessor.test.ts`

- [ ] **Step 1: Write failing adapter tests**

Test both modes with mocked OpenAI clients. The Responses assertion must contain `input_text` plus the original image data URL. The Chat Completions assertion must contain the same prompt plus strict JSON instructions and `image_url`. Both modes must normalize to a server-computed total of 82 for the Task 1 fixture. Add empty-response and malformed-JSON rejection tests.

- [ ] **Step 2: Run the adapter test and verify RED**

Run: `pnpm --dir apps/web test --run src/server/openai-accessibility-assessor.test.ts`

Expected: FAIL because the adapter does not exist.

- [ ] **Step 3: Implement both provider modes**

```ts
export function buildAccessibilityAssessmentPrompt(candidate: AssessmentCandidate): string {
  return `只评估用户已确认的单个标识。候选信息：${JSON.stringify(candidate)}\n`
    + `边框为原图 0 到 1 的归一化坐标。前四项主要判断边框内标识，第五项允许结合完整环境。`
    + `按固定维度评分：视觉辨识与对比度 25、文字可读性 25、图形与语义清晰度 20、信息简洁性 15、布置位置与环境可见性 15。`
    + `证据必须来自图片；无法确定实际字号、观看距离或色差时写入 limitations，不得编造测量值。`;
}

export async function assessSignAccessibilityWithOpenAI({ bytes, mimeType, candidate }: AssessSignInput) {
  const config = resolveAiProviderConfig();
  if (!config) throw new Error("AI provider is not configured.");
  const imageUrl = `data:${mimeType};base64,${Buffer.from(bytes).toString("base64")}`;
  const raw = config.mode === "chat-completions"
    ? await assessWithChatCompletions(client, config, imageUrl, candidate)
    : await assessWithResponses(client, config, imageUrl, candidate);
  return normalizeAccessibilityAssessment(candidate.id, raw);
}
```

Responses uses `zodTextFormat(cloudAccessibilityAssessmentSchema, "accessibility_assessment")`; Chat Completions requests strict JSON and passes response text to `parseCloudAccessibilityAssessmentText`.

- [ ] **Step 4: Run the adapter test and verify GREEN**

Run: `pnpm --dir apps/web test --run src/server/openai-accessibility-assessor.test.ts`

Expected: all adapter tests pass.

- [ ] **Step 5: Commit the adapter**

```bash
git add apps/web/src/server/openai-accessibility-assessor.ts apps/web/src/server/openai-accessibility-assessor.test.ts
git commit -m "feat: assess selected signs with cloud vision"
```

### Task 3: Expose the assessment API

**Files:**
- Create: `apps/web/src/app/api/analysis/assess/route.ts`
- Create: `apps/web/src/app/api/analysis/assess/route.test.ts`

- [ ] **Step 1: Write failing route tests**

Cover: missing API key returns 503 without invoking the adapter; malformed provider mode returns an explicit 503; missing image returns 400; invalid candidate JSON returns 400; valid multipart request returns the adapter result; adapter failure returns 502.

- [ ] **Step 2: Run the route test and verify RED**

Run: `pnpm --dir apps/web test --run src/app/api/analysis/assess/route.test.ts`

Expected: FAIL because the route does not exist.

- [ ] **Step 3: Implement multipart validation and error mapping**

```ts
export async function POST(request: Request) {
  let config;
  try { config = resolveAiProviderConfig(); }
  catch (error) {
    return NextResponse.json({ error: `AI 服务配置错误：${error instanceof Error ? error.message : "未知错误"}` }, { status: 503 });
  }
  if (!config) return NextResponse.json({ error: "云端评分尚未配置，请设置 AI_API_KEY；第三方兼容服务同时设置 AI_BASE_URL。" }, { status: 503 });

  const formData = await request.formData();
  const image = formData.get("image");
  const candidateText = formData.get("candidate");
  // Validate the File-like object with validateImageFile and parse candidateText with parseAssessmentCandidate.
  const result = await assessSignAccessibilityWithOpenAI({
    bytes: new Uint8Array(await image.arrayBuffer()), mimeType: image.type, candidate,
  });
  return NextResponse.json(result);
}
```

Return stable Chinese 400 messages for unreadable form data, missing image and invalid candidate. Log provider failures on the server and return a retryable 502 message.

- [ ] **Step 4: Run the route test and verify GREEN**

Run: `pnpm --dir apps/web test --run src/app/api/analysis/assess/route.test.ts`

Expected: all assessment route tests pass.

- [ ] **Step 5: Commit the route**

```bash
git add apps/web/src/app/api/analysis/assess/route.ts apps/web/src/app/api/analysis/assess/route.test.ts
git commit -m "feat: add selected sign assessment endpoint"
```

### Task 4: Integrate assessment into the existing analysis page

**Files:**
- Create: `apps/web/src/components/analysis/accessibility-assessment-result.tsx`
- Modify: `apps/web/src/components/analysis/new-analysis-page.tsx`
- Modify: `apps/web/src/components/analysis/new-analysis-page.test.tsx`
- Modify: `apps/web/src/app/globals.css`

- [ ] **Step 1: Write failing page-flow tests**

Add a successful assessment test that first mocks detection, selects the detected candidate, clicks `确认目标并开始适老化评分`, asserts the `/api/analysis/assess` request contains `image` and candidate JSON, then renders `适老化得分`, `82`, `良好`, all five dimension labels, evidence and recommendations. Add tests that the button is disabled without a selected candidate, a 502 response shows an error while the candidates remain visible, and selecting another candidate removes the previous assessment.

- [ ] **Step 2: Run the page test and verify RED**

Run: `pnpm --dir apps/web test --run src/components/analysis/new-analysis-page.test.tsx`

Expected: FAIL because the assessment action and result do not exist.

- [ ] **Step 3: Implement assessment state and API call**

```ts
const [assessmentStatus, setAssessmentStatus] = useState<"idle" | "assessing" | "success" | "error">("idle");
const [assessmentResult, setAssessmentResult] = useState<AccessibilityAssessmentResult | null>(null);
const selectedCandidate = result?.candidates.find(({ id }) => id === selectedCandidateId) ?? null;

function handleSelectCandidate(id: string) {
  setSelectedCandidateId(id);
  setAssessmentStatus("idle");
  setAssessmentResult(null);
  setAssessmentError(null);
}

async function handleAssess() {
  if (!file || !selectedCandidate || assessmentStatus === "assessing") return;
  const candidateIdAtRequest = selectedCandidate.id;
  const formData = new FormData();
  formData.set("image", file);
  formData.set("candidate", JSON.stringify(selectedCandidate));
  const response = await fetch("/api/analysis/assess", { method: "POST", body: formData });
  const body = await response.json();
  if (!response.ok) throw new Error(body.error ?? "适老化评分失败，请稍后重试。");
  if (body.candidateId !== candidateIdAtRequest) throw new Error("评分结果与当前标识不匹配，请重试。");
  setAssessmentResult(body);
  setAssessmentStatus("success");
}
```

Clear assessment state in `handleFileChange`, before new detection, and in `handleSelectCandidate`. Set the stepper to step 4 while assessing or after success.

- [ ] **Step 4: Render the action and normalized result**

`AccessibilityAssessmentResult` renders the overall score/100, grade, summary, five progress rows, evidence and recommendation, then strengths, issues and limitations. The action section retains the selected candidate name and a retryable error state. Add responsive CSS classes prefixed with `accessibility-assessment-` and `assessment-result-`; do not redesign the existing detection layout.

- [ ] **Step 5: Run the page test and verify GREEN**

Run: `pnpm --dir apps/web test --run src/components/analysis/new-analysis-page.test.tsx`

Expected: all analysis page tests pass.

- [ ] **Step 6: Commit the UI flow**

```bash
git add apps/web/src/components/analysis/accessibility-assessment-result.tsx apps/web/src/components/analysis/new-analysis-page.tsx apps/web/src/components/analysis/new-analysis-page.test.tsx apps/web/src/app/globals.css
git commit -m "feat: show accessibility scores for selected signs"
```

### Task 5: Full regression verification and local service refresh

**Files:**
- Verify all changed files.

- [ ] **Step 1: Run all automated checks**

```bash
pnpm --dir apps/web test --run
pnpm --dir apps/web typecheck
pnpm --dir apps/web lint
pnpm --dir apps/web build
git diff --check
```

Expected: every command exits 0 with no failed tests, type errors, lint errors or whitespace errors.

- [ ] **Step 2: Restart the persistent production service**

Remove `com.codex.signage-improve.web`, submit the same launchd label with `/opt/homebrew/bin/pnpm --dir apps/web start`, and wait until `curl --max-time 10 http://localhost:3000/analysis/new` returns HTTP 200.

- [ ] **Step 3: Verify in the in-app browser**

Open `http://localhost:3000/analysis/new`, confirm the existing upload and recognition UI loads, then confirm the new assessment action is present after a mocked or real successful detection. Check the page at desktop and narrow viewport widths for horizontal overflow.

- [ ] **Step 4: Record final repository status**

Run `git status --short` and report only the intentional pre-existing worktree changes plus this feature's commits.
