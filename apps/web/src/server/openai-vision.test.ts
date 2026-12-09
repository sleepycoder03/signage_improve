// @vitest-environment node
import { expect, test } from "vitest";
import { parseJsonResponse, toImageDataUrl } from "./openai-vision";

test("parses plain and fenced JSON responses", () => {
  expect(parseJsonResponse('{"ok":true}')).toEqual({ ok: true });
  expect(parseJsonResponse('```json\n{"ok":true}\n```')).toEqual({ ok: true });
});

test("creates an image data URL from binary input", () => {
  expect(toImageDataUrl(new Uint8Array([1, 2, 3]), "image/png"))
    .toBe("data:image/png;base64,AQID");
});
