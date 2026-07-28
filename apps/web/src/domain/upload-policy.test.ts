import { validateImageFile } from "./upload-policy";

test("accepts a jpeg within the size limit", () => {
  expect(validateImageFile({ type: "image/jpeg", size: 2_000_000 })).toEqual({ ok: true });
});

test("rejects unsupported files", () => {
  expect(validateImageFile({ type: "application/pdf", size: 2_000_000 })).toEqual({
    ok: false,
    message: "仅支持 JPG、PNG 或 WebP 图片",
  });
});

test("rejects images larger than 16 MB", () => {
  expect(validateImageFile({ type: "image/png", size: 16_000_001 })).toEqual({
    ok: false,
    message: "图片大小不能超过 16 MB",
  });
});
