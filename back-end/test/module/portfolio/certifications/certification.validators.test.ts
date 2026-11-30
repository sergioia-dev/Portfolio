import {
  validateCertificationId,
  validateCreateParts,
  validateLanguageQuery,
  validateListQuery,
  validatePublicCertificationId,
  validateUpdateParts,
  validateUserId,
} from "../../../../src/module/portfolio/certifications/validators/certification.validators";

const CERTIFICATION_ID = "2f1c9f2e-0c3b-4a1e-9a1e-3b1e3a1e3a1e";
const USER_ID = "6c1e9a1e-3b1e-4a1e-9a1e-2f1c9f2e0c3b";
const pdf = Buffer.from("%PDF-1.7\nbody");
const translations = [{ language: "es", title: "  React  ", description: "  Advanced  " }];

const readError = (validation: { error?: { code: string } } | { value: unknown }) => {
  if (!("error" in validation) || !validation.error) {
    throw new Error("expected a validation error");
  }
  return validation.error as { code: string; message: string };
};

test("create parts are trimmed and the language is normalised", () => {
  expect(validateCreateParts({ translations }, pdf)).toEqual({
    value: {
      translations: [{ language: "ES", title: "React", description: "Advanced" }],
      document: pdf,
    },
  });
});

test("create accepts translations serialised as JSON", () => {
  expect(validateCreateParts({ translations: JSON.stringify(translations) }, pdf)).toMatchObject({
    value: { translations: [{ language: "ES", title: "React", description: "Advanced" }] },
  });
});

test("create requires at least one translation", () => {
  expect(readError(validateCreateParts({}, pdf))).toMatchObject({ code: "MISSING_FIELD" });
  expect(readError(validateCreateParts({ translations: [] }, pdf))).toMatchObject({
    code: "MISSING_FIELD",
  });
  expect(readError(validateCreateParts({ translations: "[]" }, pdf))).toMatchObject({
    code: "MISSING_FIELD",
  });
});

test("create rejects malformed translation payloads", () => {
  expect(readError(validateCreateParts({ translations: "not json" }, pdf))).toMatchObject({
    code: "INVALID_FIELD",
  });
  expect(readError(validateCreateParts({ translations: [null] }, pdf))).toMatchObject({
    code: "MISSING_FIELD",
  });
  expect(
    readError(
      validateCreateParts({ translations: [{ title: "React", description: "Advanced" }] }, pdf),
    ),
  ).toMatchObject({ code: "MISSING_FIELD" });
});

test("create rejects a repeated language", () => {
  expect(
    readError(
      validateCreateParts(
        {
          translations: [
            { language: "ES", title: "React", description: "Advanced" },
            { language: " es ", title: "Otra", description: "Otra" },
          ],
        },
        pdf,
      ),
    ),
  ).toMatchObject({ code: "MSG-7" });
});

test("create treats blank text parts as missing", () => {
  expect(
    readError(
      validateCreateParts(
        { translations: [{ language: "ES", title: " ", description: "A" }] },
        pdf,
      ),
    ),
  ).toMatchObject({ code: "MISSING_FIELD" });
  expect(
    readError(
      validateCreateParts(
        { translations: [{ language: "ES", title: "React", description: " \n " }] },
        pdf,
      ),
    ),
  ).toMatchObject({ code: "MISSING_FIELD" });
});

test("create rejects non-text parts with INVALID_FIELD", () => {
  expect(
    readError(
      validateCreateParts({ translations: [{ language: "ES", title: 42, description: "A" }] }, pdf),
    ),
  ).toMatchObject({ code: "INVALID_FIELD" });
  expect(
    readError(
      validateCreateParts({ translations: [{ language: "ES", title: "A", description: 42 }] }, pdf),
    ),
  ).toMatchObject({ code: "INVALID_FIELD" });
});

test("create rejects a document that is not a PDF", () => {
  expect(readError(validateCreateParts({ translations }, undefined))).toMatchObject({
    code: "MISSING_FIELD",
  });
  expect(readError(validateCreateParts({ translations }, Buffer.alloc(0)))).toMatchObject({
    code: "MISSING_FIELD",
  });
  expect(readError(validateCreateParts({ translations }, Buffer.from("text")))).toMatchObject({
    code: "INVALID_FORMAT",
  });
  expect(
    readError(validateCreateParts({ translations }, Buffer.alloc(10 * 1024 * 1024 + 1))),
  ).toMatchObject({ code: "INVALID_FORMAT" });
});

test("create rejects titles and descriptions that are too long", () => {
  expect(
    readError(
      validateCreateParts(
        { translations: [{ language: "ES", title: "a".repeat(151), description: "A" }] },
        pdf,
      ),
    ),
  ).toMatchObject({ code: "INVALID_TITLE" });
  expect(
    readError(
      validateCreateParts(
        { translations: [{ language: "ES", title: "A", description: "a".repeat(1001) }] },
        pdf,
      ),
    ),
  ).toMatchObject({ code: "INVALID_DESCRIPTION" });
});

test("update requires translations or a document", () => {
  expect(readError(validateUpdateParts({}, undefined))).toMatchObject({ code: "MISSING_FIELD" });
  expect(readError(validateUpdateParts({}, Buffer.alloc(0)))).toMatchObject({
    code: "MISSING_FIELD",
  });
});

test("update treats an empty document as absent", () => {
  expect(validateUpdateParts({ translations }, Buffer.alloc(0))).toEqual({
    value: {
      translations: [{ language: "ES", title: "React", description: "Advanced" }],
      document: null,
    },
  });
  expect(validateUpdateParts({}, pdf)).toEqual({
    value: { translations: null, document: pdf },
  });
});

test("update rejects blank, non-text, invalid and oversized parts", () => {
  expect(
    readError(
      validateUpdateParts(
        { translations: [{ language: "ES", title: " ", description: "A" }] },
        undefined,
      ),
    ),
  ).toMatchObject({ code: "MISSING_FIELD" });
  expect(
    readError(
      validateUpdateParts(
        { translations: [{ language: "ES", title: "A", description: " " }] },
        undefined,
      ),
    ),
  ).toMatchObject({ code: "MISSING_FIELD" });
  expect(
    readError(
      validateUpdateParts(
        { translations: [{ language: "ES", title: [], description: "A" }] },
        undefined,
      ),
    ),
  ).toMatchObject({ code: "INVALID_FIELD" });
  expect(readError(validateUpdateParts({}, Buffer.from("text")))).toMatchObject({
    code: "INVALID_FORMAT",
  });
  expect(
    readError(
      validateUpdateParts(
        { translations: [{ language: "ES", title: "a".repeat(151), description: "A" }] },
        undefined,
      ),
    ),
  ).toMatchObject({ code: "INVALID_TITLE" });
  expect(
    readError(
      validateUpdateParts(
        { translations: [{ language: "ES", title: "A", description: "a".repeat(1001) }] },
        undefined,
      ),
    ),
  ).toMatchObject({ code: "INVALID_DESCRIPTION" });
});

test("ids must be UUIDs and use the documented error codes", () => {
  expect(validateCertificationId(CERTIFICATION_ID)).toEqual({ value: CERTIFICATION_ID });
  expect(readError(validateCertificationId("nope"))).toMatchObject({ code: "INVALID_ID" });
  expect(validateUserId(USER_ID)).toEqual({ value: USER_ID });
  expect(readError(validateUserId("nope"))).toMatchObject({ code: "INVALID_USER_ID" });
  expect(validatePublicCertificationId(CERTIFICATION_ID)).toEqual({ value: CERTIFICATION_ID });
  expect(readError(validatePublicCertificationId("nope"))).toMatchObject({
    code: "INVALID_CERTIFICATION_ID",
  });
});

test("list query requires a language and defaults to page 1 and limit 20", () => {
  expect(readError(validateListQuery({}))).toMatchObject({ code: "MISSING_FIELD" });
  expect(validateListQuery({ language: " es ", page: "3", limit: "5" })).toEqual({
    value: { language: "ES", limit: 5, page: 3 },
  });
  expect(validateListQuery({ language: "EN" })).toEqual({
    value: { language: "EN", limit: 20, page: 1 },
  });
});

test("list query rejects values outside its bounds", () => {
  for (const query of [
    { language: "ES", page: "0" },
    { language: "ES", page: "abc" },
    { language: "ES", limit: "0" },
    { language: "ES", limit: "101" },
    { language: "ES", limit: "1.5" },
  ]) {
    expect(readError(validateListQuery(query))).toMatchObject({ code: "INVALID_QUERY_PARAM" });
  }
});

test("the language query requires a language", () => {
  expect(validateLanguageQuery({ language: "es" })).toEqual({ value: "ES" });
  expect(readError(validateLanguageQuery({}))).toMatchObject({ code: "MISSING_FIELD" });
  expect(readError(validateLanguageQuery({ language: 42 }))).toMatchObject({
    code: "INVALID_FIELD",
  });
});
