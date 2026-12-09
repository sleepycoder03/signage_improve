import { readFileSync } from "node:fs";

const stylesheet = readFileSync("src/app/globals.css", "utf8");

test("keeps foundation cards shrinkable inside narrow grid columns", () => {
  const foundationCardRule = stylesheet.match(/\.foundation-card\s*\{([^}]*)\}/)?.[1];

  expect(foundationCardRule).toMatch(/min-width:\s*0/);
});

test("keeps the research baseline shrinkable on narrow desktop layouts", () => {
  const baselineRule = stylesheet.match(/\.baseline-panel\s*\{([^}]*)\}/)?.[1];
  const versionsRule = stylesheet.match(/\.baseline-panel__versions\s*\{([^}]*)\}/)?.[1];
  const versionRule = stylesheet.match(/\.baseline-version\s*\{([^}]*)\}/)?.[1];

  expect(baselineRule).toMatch(/minmax\(0,/);
  expect(versionsRule).toMatch(/minmax\(0,\s*1fr\)/);
  expect(versionRule).toMatch(/min-width:\s*0/);
});
