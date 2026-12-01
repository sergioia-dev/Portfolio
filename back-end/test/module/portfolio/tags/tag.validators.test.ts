import {
  isSvg,
  validateDocsUrl,
  validateFilterable,
  validateImage,
  validateListQuery,
  validateOrder,
  validateOrderIds,
  validateRemoveImage,
  validateTagId,
  validateTagName,
} from "../../../../src/module/portfolio/tags/validators/tag.validators";

const TAG_ID = "2f1c9f2e-0c3b-4a1e-9a1e-3b1e3a1e3a1e";

const readError = (validation: { error?: { code: string } } | { value: unknown }) => {
  if (!("error" in validation) || !validation.error) {
    throw new Error("expected a validation error");
  }
  return validation.error as { code: string; message: string };
};

test("a name is trimmed and accepted", () => {
  expect(validateTagName({ name: "  React  " })).toEqual({ value: "React" });
});

test("a missing name is rejected with MISSING_FIELD", () => {
  expect(readError(validateTagName({}))).toMatchObject({ code: "MISSING_FIELD" });
  expect(readError(validateTagName({ name: null }))).toMatchObject({ code: "MISSING_FIELD" });
  expect(readError(validateTagName("not an object"))).toMatchObject({ code: "MISSING_FIELD" });
});

test("an invalid name is rejected with INVALID_NAME", () => {
  for (const name of [42, "", "   ", "a".repeat(51), "bad\u0000name", "bad\nname"]) {
    expect(readError(validateTagName({ name }))).toMatchObject({ code: "INVALID_NAME" });
  }
});

test("filterable defaults to true and only accepts literal booleans", () => {
  expect(validateFilterable({})).toEqual({ value: true });
  expect(validateFilterable({ filterable: "true" })).toEqual({ value: true });
  expect(validateFilterable({ filterable: "false" })).toEqual({ value: false });
  expect(readError(validateFilterable({ filterable: "yes" }))).toMatchObject({
    code: "INVALID_FIELD",
  });
});

test("filterable is required on update", () => {
  expect(readError(validateFilterable({}, true))).toMatchObject({ code: "MISSING_FIELD" });
  expect(validateFilterable({ filterable: "false" }, true)).toEqual({ value: false });
});

test("remove_image defaults to false and validates its value", () => {
  expect(validateRemoveImage({})).toEqual({ value: false });
  expect(validateRemoveImage({ remove_image: "true" })).toEqual({ value: true });
  expect(validateRemoveImage({ remove_image: "false" })).toEqual({ value: false });
  expect(readError(validateRemoveImage({ remove_image: "1" }))).toMatchObject({
    code: "INVALID_FIELD",
  });
});

test("ids must be UUIDs", () => {
  expect(validateTagId(TAG_ID)).toEqual({ value: TAG_ID });
  expect(readError(validateTagId("not-a-uuid"))).toMatchObject({ code: "INVALID_ID" });
  expect(readError(validateTagId("not-a-uuid", "user")).message).toContain("user");
});

test("order defaults to null and accepts positive integers", () => {
  expect(validateOrder({})).toEqual({ value: null });
  expect(validateOrder({ order: null })).toEqual({ value: null });
  expect(validateOrder({ order: "3" })).toEqual({ value: 3 });
  expect(validateOrder({ order: 2 })).toEqual({ value: 2 });
});

test("order rejects non-integers below one", () => {
  for (const order of ["0", "-1", "abc", "1.5", "", 0, -2, 1.5, true]) {
    expect(readError(validateOrder({ order }))).toMatchObject({ code: "INVALID_FIELD" });
  }
});

test("order ids require a non-empty unique uuid array", () => {
  expect(readError(validateOrderIds({}))).toMatchObject({ code: "MISSING_FIELD" });
  expect(readError(validateOrderIds({ ids: null }))).toMatchObject({ code: "MISSING_FIELD" });
  for (const ids of [
    [],
    ["not-a-uuid"],
    [TAG_ID, TAG_ID],
    Array.from(
      { length: 201 },
      (_, index) => `2f1c9f2e-0c3b-4a1e-9a1e-${String(index).padStart(12, "0")}`,
    ),
  ]) {
    expect(readError(validateOrderIds({ ids }))).toMatchObject({ code: "INVALID_FIELD" });
  }
  expect(validateOrderIds({ ids: [TAG_ID] })).toEqual({ value: [TAG_ID] });
});

test("docs_url defaults to null and only accepts absolute urls", () => {
  expect(validateDocsUrl({})).toEqual({ value: null });
  expect(validateDocsUrl({ docs_url: "" })).toEqual({ value: null });
  expect(validateDocsUrl({ docs_url: "   " })).toEqual({ value: null });
  expect(validateDocsUrl({ docs_url: " https://docs.example.com/tag " })).toEqual({
    value: "https://docs.example.com/tag",
  });
  for (const docs_url of ["docs.example.com", "/docs", "not a url", 42]) {
    expect(readError(validateDocsUrl({ docs_url }))).toMatchObject({ code: "INVALID_FIELD" });
  }
  expect(
    readError(validateDocsUrl({ docs_url: `https://example.com/${"a".repeat(2048)}` })),
  ).toMatchObject({ code: "INVALID_FIELD" });
});

test("list query defaults to no restriction", () => {
  expect(validateListQuery(undefined)).toEqual({
    value: { filterable: null, image: null, docs: null, limit: 30, page: 1 },
  });
  expect(validateListQuery({ filterable: "false", image: "false", docs: "false" })).toEqual({
    value: { filterable: null, image: null, docs: null, limit: 30, page: 1 },
  });
});

test("list query parses switches, limit and page", () => {
  expect(
    validateListQuery({ filterable: "true", image: "true", docs: "true", limit: "5", page: "2" }),
  ).toEqual({
    value: { filterable: true, image: true, docs: true, limit: 5, page: 2 },
  });
});

test("list query rejects invalid values", () => {
  for (const query of [
    { limit: "0" },
    { limit: "101" },
    { limit: "ten" },
    { page: "0" },
    { page: "1.5" },
    { filterable: "all" },
    { image: "yes" },
    { docs: "1" },
  ]) {
    expect(readError(validateListQuery(query))).toMatchObject({ code: "INVALID_QUERY_PARAM" });
  }
});

test("SVG detection accepts svg roots and xml prologs only", () => {
  expect(isSvg(Buffer.from("<svg></svg>"))).toBe(true);
  expect(isSvg(Buffer.from("\uFEFF  <svg></svg>"))).toBe(true);
  expect(isSvg(Buffer.from('<?xml version="1.0"?><svg></svg>'))).toBe(true);
  expect(isSvg(Buffer.from("<html></html>"))).toBe(false);
  expect(isSvg(Buffer.from('<?xml version="1.0"?><html></html>'))).toBe(false);
});

test("images must be non-empty SVGs within size", () => {
  const svg = Buffer.from("<svg></svg>");
  expect(validateImage(undefined)).toEqual({ value: null });
  expect(validateImage(svg)).toEqual({ value: svg });
  expect(readError(validateImage(Buffer.alloc(0)))).toMatchObject({ code: "INVALID_FORMAT" });
  expect(readError(validateImage(Buffer.from("<html></html>")))).toMatchObject({
    code: "INVALID_FORMAT",
  });
  expect(readError(validateImage(Buffer.alloc(256 * 1024 + 1, 1)))).toMatchObject({
    code: "INVALID_FORMAT",
  });
});
