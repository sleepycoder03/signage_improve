# Standard Text Input Pivot Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace PDF/DOCX/image standard uploads with pasted standard text while preserving traceability, source grounding, and per-sign user confirmation.

**Architecture:** Remove document parsing dependencies and expose a text-only domain validator plus server-side AI structuring function. The existing standard parse endpoint accepts JSON text, and the per-sign scoring-basis UI uses a textarea instead of a file input. AI output remains a draft until source-grounded and explicitly confirmed.

**Tech Stack:** Next.js 16, React 19, TypeScript, Zod, OpenAI-compatible Responses/Chat APIs, Vitest.

---

### Task 5R: Replace document parsing with source-grounded standard text parsing

**Files:**
- Modify: `apps/web/package.json`
- Modify: `pnpm-lock.yaml`
- Delete: `apps/web/src/domain/standard-upload.ts`
- Delete: `apps/web/src/domain/standard-upload.test.ts`
- Delete: `apps/web/src/server/standard-document-parser.ts`
- Delete: `apps/web/src/server/standard-document-parser.test.ts`
- Create: `apps/web/src/domain/standard-text.ts`
- Create: `apps/web/src/domain/standard-text.test.ts`
- Create: `apps/web/src/server/standard-text-parser.ts`
- Create: `apps/web/src/server/standard-text-parser.test.ts`
- Restore: `apps/web/next.config.ts` to its pre-document-parser state

- [ ] Write failing tests for 20-character minimum, 100,000-character maximum, strict draft schema, fenced JSON, Responses/Chat dispatch, system-level anti-injection instructions, and source grounding.
- [ ] Run the tests and verify the text modules do not exist.
- [ ] Remove `mammoth` and `pdf-parse`; remove file parsing modules.
- [ ] Implement `validateStandardText`, typed errors, AI parsing, and normalized source-location checks.
- [ ] Verify tests, typecheck, lint, build, and commit with `refactor: use pasted standard text`.

### Task 6R: Add a JSON standard-text parsing API

**Files:**
- Create: `apps/web/src/app/api/analysis/standards/parse/route.ts`
- Create: `apps/web/src/app/api/analysis/standards/parse/route.test.ts`

- [ ] Write failing tests for JSON `{ text, sourceName, candidate }`, malformed input, validation errors, provider configuration errors, recoverable model errors, and success.
- [ ] Implement stable 400/422/503/502 mappings without returning upstream secrets.
- [ ] Verify tests and commit with `feat: add standard text parsing endpoint`.

### Task 7R: Confirm scoring basis with pasted text per sign

**Files:**
- Create: `apps/web/src/components/analysis/standard-basis-panel.tsx`
- Create: `apps/web/src/components/analysis/standard-basis-panel.test.tsx`
- Modify: `apps/web/src/components/analysis/new-analysis-page.tsx`
- Modify: `apps/web/src/components/analysis/new-analysis-page.test.tsx`
- Modify: `apps/web/src/app/globals.css`

- [ ] Write failing tests for per-sign textarea input, independent parsing state, built-in references, accessibility-only selection, user confirmation, and upcoming-standard rejection.
- [ ] Implement textarea submission to `/api/analysis/standards/parse` and show the source-grounded draft.
- [ ] Only explicit confirmation changes that sign to `dual-track`; errors never block other signs.
- [ ] Verify responsive layout and commit with `feat: confirm scoring basis for each sign`.

### Task 8R: Update copy for the text-only fallback

**Files:**
- Modify existing upload/method/score copy components identified by the current codebase.

- [ ] Replace “上传 PDF/DOCX/图片” language with “粘贴标准题录与相关条款原文”.
- [ ] State that AI only structures supplied text and user confirmation is mandatory.
- [ ] Verify component tests and commit with `docs: explain pasted standard text workflow`.

### Task 9: Full verification

- [ ] Run all tests, typecheck, lint, production build, and `git diff --check`.
- [ ] Test the complete flow in the browser with multiple signs at 830×833 and 1280×800 without horizontal overflow.
