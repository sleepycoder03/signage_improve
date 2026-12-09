import type { SignCandidate } from "./sign-detection";
import {
  findStandardReferences,
  getStandardCatalog,
  resolveAssessmentRoute,
  type CurrentStandardReference,
  type StandardMatch,
} from "./standard-matching";

const safetyCandidate: SignCandidate = {
  id: "candidate-1",
  label: "禁止吸烟",
  category: "safety-warning",
  confidence: 0.96,
  description: "带有禁止和安全警告含义的红色图形标识",
  box: { left: 0.1, top: 0.1, width: 0.4, height: 0.2 },
  assessment: {
    accessibilityEnabled: true,
    standardEligibility: "likely",
    standardReason: "安全警示标识",
  },
};

const fireCandidate: SignCandidate = {
  ...safetyCandidate,
  label: "消防设施设置",
  category: "fire-emergency",
  description: "灭火器安装位置标识",
  assessment: {
    ...safetyCandidate.assessment,
    standardReason: "消防应急标识",
  },
};

const assessmentDate = new Date("2026-07-29T00:00:00+08:00");

const catalogMetadata = [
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
] as const;

test("returns a dated copy of the complete standard catalog", () => {
  const reviewDate = new Date("2026-07-31T12:00:00+08:00");
  const references = getStandardCatalog(reviewDate);

  expect(references).toEqual([
    expect.objectContaining({ code: "GB 2894-2025", status: "current" }),
    expect.objectContaining({ code: "GB 13495.1-2015", status: "current" }),
    expect.objectContaining({ code: "GB 13495.3-2026", status: "upcoming" }),
  ]);

  references[0].categories.push("fire-emergency");
  expect(getStandardCatalog(reviewDate)[0].categories).toEqual(["safety-warning"]);
});

test("returns category-matched official safety references without auto-confirming them", () => {
  const references = findStandardReferences(safetyCandidate, assessmentDate);

  expect(references).toEqual([
    expect.objectContaining({
      id: "gb-2894-2025",
      code: "GB 2894-2025",
      name: "安全色和安全标志",
      effectiveDate: "2026-03-01",
      status: "current",
      sourceUrl: "https://openstd.samr.gov.cn/bzgk/std/newGbInfo?hcno=26CD7C428F2BF6AE971F84D22D7B72BB",
      categories: ["safety-warning"],
      keywords: ["警告", "禁止", "指令", "安全"],
      confirmedByUser: false,
    }),
  ]);
  expect(references.every((reference) => reference.confirmedByUser === false)).toBe(true);
});

test.each(catalogMetadata)("keeps complete traceable metadata for $code", (expected) => {
  for (const category of expected.categories) {
    const reference = findStandardReferences(
      { ...safetyCandidate, category, label: "题录查询", description: "核对标准元数据" },
      assessmentDate,
    ).find(({ id }) => id === expected.id);

    expect(reference).toMatchObject(expected);
  }
});

test("ranks references with more label and description keyword hits first", () => {
  const references = findStandardReferences(fireCandidate, assessmentDate);

  expect(references.map(({ code }) => code)).toEqual([
    "GB 13495.3-2026",
    "GB 13495.1-2015",
  ]);
});

test("marks GB 13495.3-2026 as upcoming on 2026-07-29", () => {
  const references = findStandardReferences(fireCandidate, assessmentDate);

  expect(references.find(({ code }) => code === "GB 13495.3-2026")?.status).toBe("upcoming");
});

test("marks a standard current on its effective date", () => {
  const references = findStandardReferences(
    fireCandidate,
    new Date("2026-08-01T00:00:00+08:00"),
  );

  expect(references.find(({ code }) => code === "GB 13495.3-2026")?.status).toBe("current");
});

test.each([
  "traffic-control",
  "wayfinding",
  "room-identification",
  "public-facility",
  "information-notice",
  "commercial-service",
  "other-sign",
] as const)("never returns national-standard references for non-safety category %s", (category) => {
  const references = findStandardReferences(
    { ...safetyCandidate, category, label: "卫生间导向", description: "公共设施图形符号" },
    assessmentDate,
  );

  expect(references).toEqual([]);
});

test("routes a not-found match to accessibility only", () => {
  expect(resolveAssessmentRoute({ standardMatch: { status: "not-found" } })).toBe("accessibility-only");
});

test("routes references needing user review to needs-review", () => {
  const references = findStandardReferences(fireCandidate, assessmentDate);

  expect(resolveAssessmentRoute({
    standardMatch: { status: "needs-review", references },
  })).toBe("needs-review");
});

test("routes a user-confirmed current match to dual-track", () => {
  const reference = findStandardReferences(fireCandidate, assessmentDate).find(
    (candidateReference): candidateReference is CurrentStandardReference => (
      candidateReference.status === "current"
    ),
  )!;

  expect(resolveAssessmentRoute({
    standardMatch: {
      status: "matched",
      reference,
      clauses: [{
        id: "clause-1",
        reference: "4.1",
        text: "经用户确认的相关条款摘要",
        relevance: "与消防设施设置相关",
        page: 6,
      }],
      confirmedByUser: true,
    },
  })).toBe("dual-track");
});

test("keeps an untrusted upcoming matched reference in needs-review", () => {
  const upcomingReference = findStandardReferences(fireCandidate, assessmentDate).find(
    ({ status }) => status === "upcoming",
  )!;
  const unsafeBoundaryMatch = {
    status: "matched",
    reference: upcomingReference,
    clauses: [],
    confirmedByUser: true,
  } as unknown as StandardMatch;

  expect(resolveAssessmentRoute({ standardMatch: unsafeBoundaryMatch })).toBe("needs-review");
});

test("routes a not-applicable match to accessibility only", () => {
  expect(resolveAssessmentRoute({
    standardMatch: { status: "not-applicable", reason: "该标识无适用标准" },
  })).toBe("accessibility-only");
});
