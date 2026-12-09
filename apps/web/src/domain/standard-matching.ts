import type { SignCategory } from "./sign-categories";
import type { SignCandidate } from "./sign-detection";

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

// StandardReference remains the unconfirmed catalog snapshot; confirmation belongs to StandardMatch.
export type CurrentStandardReference = StandardReference & { status: "current" };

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
  | {
      status: "matched";
      reference: CurrentStandardReference;
      clauses: StandardClause[];
      confirmedByUser: true;
    }
  | { status: "not-applicable"; reason: string };

export type AssessmentRoute = "dual-track" | "accessibility-only" | "needs-review";

type CatalogEntry = Omit<StandardReference, "status" | "confirmedByUser">;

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
    id: "gb-13495-3-2026",
    code: "GB 13495.3-2026",
    name: "消防安全标志 第3部分：设置要求",
    effectiveDate: "2026-08-01",
    sourceUrl: "https://openstd.samr.gov.cn/bzgk/std/newGbInfo?hcno=E430E8F3B52A6CD5AB7E2DEC00F5C1EE",
    categories: ["fire-emergency"],
    keywords: ["消防", "设置", "安装"],
  },
] satisfies CatalogEntry[];

const nationalStandardCategories = ["safety-warning", "fire-emergency"] as const;

export function usesNationalStandard(category: SignCategory): boolean {
  return (nationalStandardCategories as readonly SignCategory[]).includes(category);
}

function effectiveDateInChina(effectiveDate: string): Date {
  return new Date(`${effectiveDate}T00:00:00+08:00`);
}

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

export function findStandardReferences(
  candidate: Pick<SignCandidate, "category" | "label" | "description">,
  date: Date,
): StandardReference[] {
  if (!usesNationalStandard(candidate.category)) return [];

  const searchableText = `${candidate.label} ${candidate.description}`;

  return catalog
    .map((entry, catalogIndex) => ({
      entry,
      catalogIndex,
      keywordHits: entry.keywords.filter((keyword) => searchableText.includes(keyword)).length,
    }))
    .filter(({ entry }) => (entry.categories as readonly SignCategory[]).includes(candidate.category))
    .sort((left, right) => (
      right.keywordHits - left.keywordHits || left.catalogIndex - right.catalogIndex
    ))
    .map(({ entry }) => materializeCatalogEntry(entry, date));
}

export function resolveAssessmentRoute(
  { standardMatch }: { standardMatch: StandardMatch },
): AssessmentRoute {
  if (standardMatch.status === "matched") {
    return standardMatch.reference.status === "current" ? "dual-track" : "needs-review";
  }
  if (standardMatch.status === "needs-review") return "needs-review";
  return "accessibility-only";
}
