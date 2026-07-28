# Initial Platform Vertical Slice Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]` / `- [x]`) syntax for tracking.

**Goal:** Build a polished, runnable desktop-first web foundation for the age-friendly safety-sign platform, including the research dashboard, the five-step analysis entry flow, domain contracts, and route shells for the remaining MVP areas.

**Architecture:** Use a pnpm workspace with a Next.js App Router frontend. Keep domain models and deterministic task-state rules separate from React components so the future FastAPI service can adopt the same contract. This first slice uses typed fixture data and browser-local interaction only; image detection, persistence, worker jobs, AI calls, and report generation remain later plans.

**Tech Stack:** Next.js 16, React 19, TypeScript, CSS Modules/global CSS, Lucide React, Vitest, Testing Library, jsdom, pnpm.

---

## Scope and file map

This plan intentionally covers only the first independently testable sub-project from the approved specification.

- `package.json`, `pnpm-workspace.yaml`: repository commands and workspace declaration.
- `apps/web/package.json`, `apps/web/next.config.ts`, `apps/web/tsconfig.json`: frontend runtime and compiler setup.
- `apps/web/vitest.config.ts`, `apps/web/vitest.setup.ts`: component and domain test setup.
- `apps/web/src/domain/analysis-task.ts`: task states, transition rules, labels, and status metadata.
- `apps/web/src/domain/dashboard.ts`: typed dashboard view model and fixture repository.
- `apps/web/src/components/layout/*`: product shell, sidebar, header, navigation.
- `apps/web/src/components/dashboard/*`: version summary, metrics, quick start, recent task table.
- `apps/web/src/components/analysis/*`: five-step indicator, upload dropzone, processing/privacy notice.
- `apps/web/src/app/*`: routes for dashboard, new analysis, scoring profiles, history, and methodology.
- `apps/web/src/app/globals.css`: visual tokens, responsive layout, focus states, and reusable primitives.

Out of scope for this slice: FastAPI, SQLite, Redis, actual uploads, document parsing, computer vision, scoring, image generation, PDF export, and task deletion. Those need separate TDD plans because they are independent subsystems.

### Task 1: Scaffold the tested web workspace

**Files:**
- Create: `package.json`
- Create: `pnpm-workspace.yaml`
- Create: `apps/web/package.json`
- Create: `apps/web/next.config.ts`
- Create: `apps/web/tsconfig.json`
- Create: `apps/web/next-env.d.ts`
- Create: `apps/web/vitest.config.ts`
- Create: `apps/web/vitest.setup.ts`
- Create: `apps/web/src/app/layout.tsx`
- Create: `apps/web/src/app/page.tsx`
- Create: `apps/web/src/app/globals.css`
- Test: `apps/web/src/app/page.test.tsx`

- [x] **Step 1: Write the failing home-page smoke test**

```tsx
import { render, screen } from "@testing-library/react";
import HomePage from "./page";

test("renders the product dashboard heading", () => {
  render(<HomePage />);
  expect(screen.getByRole("heading", { name: "安全标识研究工作台" })).toBeInTheDocument();
});
```

- [x] **Step 2: Run the test and verify it cannot run before workspace setup**

Run: `pnpm --dir apps/web test --run src/app/page.test.tsx`
Expected: FAIL because the web package and test runner do not exist.

- [x] **Step 3: Create the workspace and minimal page**

Create scripts for `dev`, `build`, `test`, `typecheck`, and `lint`. Configure the `@/*` alias and jsdom. Implement a minimal layout importing `globals.css` and a page containing the exact heading `安全标识研究工作台`.

- [x] **Step 4: Install dependencies and run the smoke test**

Run: `pnpm install && pnpm --dir apps/web test --run src/app/page.test.tsx`
Expected: PASS, 1 test.

- [x] **Step 5: Commit the scaffold**

```bash
git add package.json pnpm-workspace.yaml pnpm-lock.yaml apps/web
git commit -m "chore: scaffold tested web workspace"
```

### Task 2: Define deterministic analysis task states

**Files:**
- Create: `apps/web/src/domain/analysis-task.ts`
- Test: `apps/web/src/domain/analysis-task.test.ts`

- [x] **Step 1: Write failing tests for state labels and legal transitions**

```ts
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
```

- [x] **Step 2: Run the domain test and verify RED**

Run: `pnpm --dir apps/web test --run src/domain/analysis-task.test.ts`
Expected: FAIL because `analysis-task.ts` does not exist.

- [x] **Step 3: Implement the frozen state union and transition map**

Define the specification states: `draft`, `uploaded`, `detecting`, `candidate_selection`, `correction`, `standardized`, `evaluating`, `evaluated`, `generating`, `completed`, `failed`. Export `AnalysisTaskStatus`, `canTransition(from, to)`, `getTaskStatusMeta(status)`, and a Chinese label/tone mapping. Only adjacent happy-path transitions are legal; any background state may enter `failed`.

- [x] **Step 4: Run the domain tests**

Run: `pnpm --dir apps/web test --run src/domain/analysis-task.test.ts`
Expected: PASS, 3 tests.

- [x] **Step 5: Commit the domain contract**

```bash
git add apps/web/src/domain
git commit -m "feat: define analysis task state contract"
```

### Task 3: Build the accessible application shell

**Files:**
- Create: `apps/web/src/components/layout/app-shell.tsx`
- Create: `apps/web/src/components/layout/sidebar.tsx`
- Create: `apps/web/src/components/layout/topbar.tsx`
- Create: `apps/web/src/components/layout/navigation.ts`
- Modify: `apps/web/src/app/layout.tsx`
- Modify: `apps/web/src/app/globals.css`
- Test: `apps/web/src/components/layout/app-shell.test.tsx`

- [x] **Step 1: Write a failing navigation test**

```tsx
render(<AppShell pathname="/">内容</AppShell>);
expect(screen.getByRole("navigation", { name: "主导航" })).toBeInTheDocument();
expect(screen.getByRole("link", { name: "工作台" })).toHaveAttribute("aria-current", "page");
expect(screen.getByText("适老化指南 v1.2")).toBeInTheDocument();
```

- [x] **Step 2: Run the shell test and verify RED**

Run: `pnpm --dir apps/web test --run src/components/layout/app-shell.test.tsx`
Expected: FAIL because the shell components do not exist.

- [x] **Step 3: Implement shell components and visual tokens**

Use a deep ink sidebar, warm paper page surface, safety-teal primary action, amber evidence accents, and high-contrast typography. Include skip link, semantic navigation, visible keyboard focus, current profile/standard versions, cloud-processing indicator, and a compact mobile header. Avoid gradients. Use Lucide icons with text labels.

- [x] **Step 4: Run the shell test and typecheck**

Run: `pnpm --dir apps/web test --run src/components/layout/app-shell.test.tsx && pnpm --dir apps/web typecheck`
Expected: PASS and no TypeScript errors.

- [x] **Step 5: Commit the shell**

```bash
git add apps/web/src/components/layout apps/web/src/app/layout.tsx apps/web/src/app/globals.css
git commit -m "feat: add accessible research platform shell"
```

### Task 4: Implement the dashboard vertical slice

**Files:**
- Create: `apps/web/src/domain/dashboard.ts`
- Create: `apps/web/src/components/dashboard/dashboard-page.tsx`
- Create: `apps/web/src/components/dashboard/version-panel.tsx`
- Create: `apps/web/src/components/dashboard/metric-card.tsx`
- Create: `apps/web/src/components/dashboard/recent-task-table.tsx`
- Create: `apps/web/src/components/dashboard/workflow-card.tsx`
- Modify: `apps/web/src/app/page.tsx`
- Modify: `apps/web/src/app/globals.css`
- Test: `apps/web/src/components/dashboard/dashboard-page.test.tsx`

- [x] **Step 1: Write a failing dashboard behavior test**

Render the dashboard with fixture data and assert:

```tsx
expect(screen.getByText("适老化指南 v1.2")).toBeInTheDocument();
expect(screen.getByText("GB 安全标识规则包 2026.07")).toBeInTheDocument();
expect(screen.getByRole("link", { name: /新建标识分析/ })).toHaveAttribute("href", "/analysis/new");
expect(screen.getByText("养老机构东侧走廊")).toBeInTheDocument();
expect(screen.getByText("72")).toBeInTheDocument();
```

- [x] **Step 2: Run the dashboard test and verify RED**

Run: `pnpm --dir apps/web test --run src/components/dashboard/dashboard-page.test.tsx`
Expected: FAIL because dashboard modules do not exist.

- [x] **Step 3: Implement typed fixture data and dashboard components**

The dashboard must show: current scoring/standard versions, new-analysis call to action, queue status, completed count, average score, review count, a recent-task table, and a five-step research workflow explanation. Status badges must come from `getTaskStatusMeta` rather than duplicated strings.

- [x] **Step 4: Run dashboard and complete test suite**

Run: `pnpm --dir apps/web test --run src/components/dashboard/dashboard-page.test.tsx && pnpm --dir apps/web test --run`
Expected: PASS with all tests green.

- [x] **Step 5: Commit the dashboard**

```bash
git add apps/web/src/domain/dashboard.ts apps/web/src/components/dashboard apps/web/src/app/page.tsx apps/web/src/app/globals.css
git commit -m "feat: build research dashboard vertical slice"
```

### Task 5: Build the five-step analysis entry flow

**Files:**
- Create: `apps/web/src/components/analysis/analysis-stepper.tsx`
- Create: `apps/web/src/components/analysis/upload-dropzone.tsx`
- Create: `apps/web/src/components/analysis/new-analysis-page.tsx`
- Create: `apps/web/src/domain/upload-policy.ts`
- Create: `apps/web/src/app/analysis/new/page.tsx`
- Test: `apps/web/src/domain/upload-policy.test.ts`
- Test: `apps/web/src/components/analysis/new-analysis-page.test.tsx`

- [x] **Step 1: Write failing upload-policy tests**

```ts
expect(validateImageFile({ type: "image/jpeg", size: 2_000_000 })).toEqual({ ok: true });
expect(validateImageFile({ type: "application/pdf", size: 2_000_000 })).toEqual({
  ok: false,
  message: "仅支持 JPG、PNG 或 WebP 图片",
});
expect(validateImageFile({ type: "image/png", size: 16_000_001 })).toEqual({
  ok: false,
  message: "图片大小不能超过 16 MB",
});
```

- [x] **Step 2: Run upload-policy tests and verify RED**

Run: `pnpm --dir apps/web test --run src/domain/upload-policy.test.ts`
Expected: FAIL because the validator does not exist.

- [x] **Step 3: Implement the minimal upload policy**

Accept JPEG, PNG, and WebP; reject files over 16 MB; return a discriminated result with an exact user-facing message.

- [x] **Step 4: Write the failing analysis-page component test**

Assert that the page contains all five step names, the upload control, format limits, privacy notice, image-quality guidance, and a disabled continue button before file selection.

- [x] **Step 5: Run the page test and verify RED**

Run: `pnpm --dir apps/web test --run src/components/analysis/new-analysis-page.test.tsx`
Expected: FAIL because the page components do not exist.

- [x] **Step 6: Implement the interactive upload entry page**

Provide drag/drop and file-picker input, client-side validation, selected-file summary, remove action, and enabled `开始识别候选标识` button after a valid selection. Do not upload or fake processing. The five-step indicator must mark `上传照片` current and later steps pending.

- [x] **Step 7: Run focused and full tests**

Run: `pnpm --dir apps/web test --run src/domain/upload-policy.test.ts src/components/analysis/new-analysis-page.test.tsx && pnpm --dir apps/web test --run`
Expected: PASS with all tests green.

- [x] **Step 8: Commit the analysis entry flow**

```bash
git add apps/web/src/domain/upload-policy.ts apps/web/src/components/analysis apps/web/src/app/analysis
git commit -m "feat: add analysis upload entry flow"
```

### Task 6: Add the remaining information-architecture route shells

**Files:**
- Create: `apps/web/src/components/shared/section-placeholder.tsx`
- Create: `apps/web/src/app/scoring-profiles/page.tsx`
- Create: `apps/web/src/app/history/page.tsx`
- Create: `apps/web/src/app/methodology/page.tsx`
- Test: `apps/web/src/app/routes.test.tsx`

- [x] **Step 1: Write a failing route-shell test**

Render each route component and assert exact headings: `评分体系`, `历史任务`, and `方法与数据说明`. Assert each page clearly labels its current first-release status and describes the next functional milestone without using fake buttons.

- [x] **Step 2: Run the route test and verify RED**

Run: `pnpm --dir apps/web test --run src/app/routes.test.tsx`
Expected: FAIL because the route components do not exist.

- [x] **Step 3: Implement useful, honest route shells**

Each shell should reuse the app typography and panel styles, explain what the approved specification includes, and expose no controls that pretend to work. Add small structured previews: scoring rule fields, history filters, and evidence/version principles.

- [x] **Step 4: Run route tests and typecheck**

Run: `pnpm --dir apps/web test --run src/app/routes.test.tsx && pnpm --dir apps/web typecheck`
Expected: PASS and no TypeScript errors.

- [x] **Step 5: Commit route shells**

```bash
git add apps/web/src/components/shared apps/web/src/app/scoring-profiles apps/web/src/app/history apps/web/src/app/methodology apps/web/src/app/routes.test.tsx
git commit -m "feat: add platform route foundations"
```

### Task 7: Verify production build and browser experience

**Files:**
- Modify only if verification reveals defects.

- [x] **Step 1: Run complete automated verification**

Run: `pnpm --dir apps/web test --run && pnpm --dir apps/web typecheck && pnpm --dir apps/web build`
Expected: all tests pass, typecheck exits 0, and Next.js production build exits 0.

- [x] **Step 2: Launch the development server**

Run: `pnpm --dir apps/web dev`
Expected: localhost server starts without runtime errors.

- [x] **Step 3: Browser QA at desktop and mobile widths**

Check `/`, `/analysis/new`, `/scoring-profiles`, `/history`, and `/methodology`. Verify no horizontal overflow, navigation current state, visible keyboard focus, readable Chinese typography, upload selection/removal behavior, and console free of errors.

- [x] **Step 4: Capture screenshots**

Save desktop dashboard and analysis-entry screenshots under `artifacts/qa/` for review; keep the directory ignored unless the user asks to version the images.

- [x] **Step 5: Commit any QA fixes**

```bash
git add apps/web
git commit -m "fix: resolve initial platform qa findings"
```

## Self-review

- **Spec coverage for this sub-project:** Covers the desktop-first web shell, home/task panel, current rule versions, recent task state, five-step analysis structure, upload validation, privacy/quality notices, and route-level information architecture.
- **Deliberate gaps:** Backend API, persistence, workers, real detection/correction, scoring engines, standard packs, optimization, reports, and deletion are explicitly deferred to separate plans; they cannot be responsibly implemented in the same first vertical slice.
- **TDD:** Every domain function and interactive surface begins with a failing test. Visual-only CSS receives browser QA in addition to component assertions.
- **No fake functionality:** Non-implemented sections are explanatory shells, and the upload page stops before pretending to run detection.
- **No placeholders:** The plan contains exact files, commands, assertions, behavior, and completion criteria.
