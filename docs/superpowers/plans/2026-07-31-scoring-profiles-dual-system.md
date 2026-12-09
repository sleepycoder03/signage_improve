# Dual Scoring Profiles Page Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the scoring-profile placeholder with a production-ready page that explains the 100-point accessibility rubric and the non-scoring national-standard noncompliance review.

**Architecture:** Reuse `assessmentDimensions` as the single source of truth for accessibility weights and expose a read-only materialized national-standard catalog from `standard-matching.ts`. Render both systems in a server component with static explanatory metadata and responsive CSS; no client state or new API routes are required.

**Tech Stack:** Next.js App Router, React, TypeScript, Vitest, Testing Library, CSS.

---

## File Structure

- Modify `apps/web/src/domain/standard-matching.ts`: expose a read-only dated catalog used by matching and the page.
- Modify `apps/web/src/domain/standard-matching.test.ts`: verify dated catalog statuses and immutability-by-copy behavior.
- Create `apps/web/src/app/scoring-profiles/page.test.tsx`: specify the complete scoring-page content.
- Modify `apps/web/src/app/routes.test.tsx`: remove the scoring route from the obsolete placeholder assertion.
- Modify `apps/web/src/app/scoring-profiles/page.tsx`: render the confirmed two-section design.
- Modify `apps/web/src/app/globals.css`: add responsive scoring-profile styles and remove obsolete scoring placeholder rules only when unused.

### Task 1: Expose the Standard Catalog Safely

**Files:**
- Modify: `apps/web/src/domain/standard-matching.test.ts`
- Modify: `apps/web/src/domain/standard-matching.ts`

- [ ] **Step 1: Write the failing catalog test**

Add tests that call `getStandardCatalog(new Date("2026-07-31T12:00:00+08:00"))` and assert:

```ts
expect(getStandardCatalog(reviewDate)).toEqual([
  expect.objectContaining({ code: "GB 2894-2025", status: "current" }),
  expect.objectContaining({ code: "GB 13495.1-2015", status: "current" }),
  expect.objectContaining({ code: "GB 13495.3-2026", status: "upcoming" }),
]);
```

Also mutate a returned `categories` array and assert a second call still returns the original category, proving callers receive copies.

- [ ] **Step 2: Run the focused test and verify RED**

Run:

```bash
pnpm --dir apps/web test --run src/domain/standard-matching.test.ts
```

Expected: failure because `getStandardCatalog` is not exported.

- [ ] **Step 3: Implement the minimal catalog API**

In `standard-matching.ts`, add a mapper shared by page and matcher:

```ts
function materializeCatalogEntry(entry: CatalogEntry, date: Date): StandardReference {
  return {
    ...entry,
    categories: [...entry.categories],
    keywords: [...entry.keywords],
    status: effectiveDateInChina(entry.effectiveDate) > date ? "upcoming" : "current",
    confirmedByUser: false,
  };
}

export function getStandardCatalog(date: Date): StandardReference[] {
  return catalog.map((entry) => materializeCatalogEntry(entry, date));
}
```

Refactor `findStandardReferences` to perform ranking on catalog entries and use `materializeCatalogEntry` for its final mapping.

- [ ] **Step 4: Run the focused test and verify GREEN**

Run:

```bash
pnpm --dir apps/web test --run src/domain/standard-matching.test.ts
```

Expected: all standard-matching tests pass.

- [ ] **Step 5: Commit the catalog change**

```bash
git add apps/web/src/domain/standard-matching.ts apps/web/src/domain/standard-matching.test.ts
git commit -m "feat: expose dated national standard catalog"
```

### Task 2: Specify the Completed Scoring Page

**Files:**
- Create: `apps/web/src/app/scoring-profiles/page.test.tsx`
- Modify: `apps/web/src/app/routes.test.tsx`

- [ ] **Step 1: Write the scoring page tests**

Use `vi.setSystemTime(new Date("2026-07-31T12:00:00+08:00"))` and render `ScoringProfilesPage`. Assert:

```ts
expect(screen.getByRole("heading", { name: "适老化评分准则" })).toBeInTheDocument();
expect(screen.getByRole("heading", { name: "国家标准核验准则" })).toBeInTheDocument();
expect(screen.getByText("国家标准不计分，仅列出不符合项")).toBeInTheDocument();
```

For every `assessmentDimensions` entry, assert its label and `${maxScore} 分` appear. Assert the five weights total 100 in the test fixture. Assert all five grade labels appear.

Assert standard rows contain:

```ts
expect(screen.getByText("GB 2894-2025")).toBeInTheDocument();
expect(screen.getByText("GB 13495.1-2015")).toBeInTheDocument();
expect(screen.getByText("GB 13495.3-2026")).toBeInTheDocument();
expect(screen.getByText("2026-08-01 起实施")).toBeInTheDocument();
```

Assert the route no longer contains `第一阶段 · 结构预览`, `指南解析流程`, or `下一阶段将接入`.

Update `routes.test.tsx` so only History and Methodology continue to use the placeholder-shell parameterized test.

- [ ] **Step 2: Run the page tests and verify RED**

Run:

```bash
pnpm --dir apps/web test --run src/app/scoring-profiles/page.test.tsx src/app/routes.test.tsx
```

Expected: the new page test fails because the current page still renders placeholder content.

### Task 3: Implement the Two-Section Page

**Files:**
- Modify: `apps/web/src/app/scoring-profiles/page.tsx`
- Modify: `apps/web/src/app/globals.css`

- [ ] **Step 1: Replace placeholder page content**

Implement a server-rendered page with:

```tsx
const dimensionDetails: Record<AssessmentDimensionKey, {
  summary: string;
  checks: string[];
}> = { /* complete five-dimension copy from the approved spec */ };

const standardReviewDetails: Record<string, {
  scope: string;
  checks: string[];
}> = { /* details for the three catalog ids */ };
```

Render:

- A standard `foundation-page` header with `SCORING PROFILE`, the page title, current-use description, and an “分析流程已启用” status chip.
- `<section aria-labelledby="accessibility-rubric-heading">` with five dimension cards and grade bands.
- `<section aria-labelledby="national-standard-heading">` with the non-scoring notice, applicable/non-applicable category explanation, and catalog cards from `getStandardCatalog(new Date())`.
- Each catalog card includes code, name, effective date, text status (`现行` or `待生效`), scope, checks, and an official source link using the existing `sourceUrl`.
- A field-evidence note explaining that installation height, distance, and other unobservable conditions require field review.

Do not render upload, editing, publishing, PDF parsing, or standards scoring controls.

- [ ] **Step 2: Add responsive page styles**

Add focused classes such as:

```css
.scoring-system-stack { display: grid; min-width: 0; gap: 22px; }
.scoring-system-card { min-width: 0; overflow: hidden; border: 1px solid var(--line); border-radius: 14px; background: #fff; }
.scoring-dimension-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
.standard-catalog-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
```

At `max-width: 680px`, switch all scoring grids to one column. Ensure long standard names and links wrap with `overflow-wrap: anywhere`, and all grid children have `min-width: 0`.

- [ ] **Step 3: Run focused tests and verify GREEN**

Run:

```bash
pnpm --dir apps/web test --run src/app/scoring-profiles/page.test.tsx src/app/routes.test.tsx
```

Expected: all focused page and route tests pass.

- [ ] **Step 4: Commit the page implementation**

```bash
git add apps/web/src/app/scoring-profiles/page.tsx apps/web/src/app/scoring-profiles/page.test.tsx apps/web/src/app/routes.test.tsx apps/web/src/app/globals.css
git commit -m "feat: complete dual scoring profiles page"
```

### Task 4: Full Verification and Browser QA

**Files:**
- Verify only; modify implementation files only if a test or visual defect is found.

- [ ] **Step 1: Run all automated checks**

```bash
pnpm --dir apps/web test --run
pnpm --dir apps/web typecheck
pnpm --dir apps/web lint
pnpm --dir apps/web build
git diff --check
```

Expected: every command exits successfully.

- [ ] **Step 2: Start or restart the local app**

Use the repository's existing development-service workflow, then verify:

```bash
curl -I http://localhost:3000/scoring-profiles
```

Expected: HTTP 200.

- [ ] **Step 3: Verify desktop layout**

Open `http://localhost:3000/scoring-profiles`; verify both sections, five dimensions, grade bands, all three standards, current/upcoming labels, official links, and no browser console errors.

- [ ] **Step 4: Verify responsive layouts**

Check 830px and 390px viewports. Confirm:

```js
({
  scrollWidth: document.documentElement.scrollWidth,
  clientWidth: document.documentElement.clientWidth,
  hasHorizontalOverflow: document.documentElement.scrollWidth > document.documentElement.clientWidth,
})
```

Expected: `hasHorizontalOverflow: false` at both widths.

- [ ] **Step 5: Final status check**

```bash
git status --short
git log --oneline -5
```

Expected: clean working tree except ignored local runtime files, with the scoring page commits at HEAD.
