import { readFileSync } from "node:fs";

const stylesheet = readFileSync("src/app/globals.css", "utf8");

test("keeps foundation cards shrinkable inside narrow grid columns", () => {
  const foundationCardRule = stylesheet.match(/\.foundation-card\s*\{([^}]*)\}/)?.[1];

  expect(foundationCardRule).toMatch(/min-width:\s*0/);
});
