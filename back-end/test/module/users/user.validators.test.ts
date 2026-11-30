import {
  isValidUserId,
  validateImage,
  validateUpdateMe,
} from "../../../src/module/users/validators/user.validators";

const expectCode = (body: unknown, code: string) => {
  const result = validateUpdateMe(body);
  expect("error" in result && result.error.code).toBe(code);
};

const jpeg = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10]);
const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00]);
const webp = Buffer.concat([
  Buffer.from("RIFF"),
  Buffer.from([0x24, 0x00, 0x00, 0x00]),
  Buffer.from("WEBP"),
]);

test("accepts a complete flat update and maps fields to camelCase", () => {
  const result = validateUpdateMe({
    username: "john-doe",
    email: "john@example.com",
    password: "Password1!",
    full_name: "John Doe",
    phone: "+573001234567",
    country: "Colombia",
    github_url: "https://github.com/john",
    gitlab_url: "https://gitlab.com/john",
    linkedin_url: "https://linkedin.com/in/john",
    daily_dev_url: "https://app.daily.dev/john",
    business_email: "john@company.com",
    remove_image: "true",
  });

  expect(result).toEqual({
    value: {
      username: "john-doe",
      email: "john@example.com",
      password: "Password1!",
      information: {
        fullName: "John Doe",
        phone: "+573001234567",
        country: "Colombia",
        githubUrl: "https://github.com/john",
        gitlabUrl: "https://gitlab.com/john",
        linkedinUrl: "https://linkedin.com/in/john",
        dailyDevUrl: "https://app.daily.dev/john",
        businessEmail: "john@company.com",
      },
    },
  });
});

test("accepts null to clear nullable information fields", () => {
  expect(
    validateUpdateMe({
      full_name: null,
      phone: null,
      country: null,
      github_url: null,
      gitlab_url: null,
      linkedin_url: null,
      business_email: null,
    }),
  ).toEqual({
    value: {
      information: {
        fullName: null,
        phone: null,
        country: null,
        githubUrl: null,
        gitlabUrl: null,
        linkedinUrl: null,
        businessEmail: null,
      },
    },
  });
});

test("treats empty strings as null to clear nullable information fields", () => {
  expect(
    validateUpdateMe({
      full_name: "",
      phone: "",
      country: "",
      github_url: "",
      gitlab_url: "",
      linkedin_url: "",
      business_email: "",
    }),
  ).toEqual({
    value: {
      information: {
        fullName: null,
        phone: null,
        country: null,
        githubUrl: null,
        gitlabUrl: null,
        linkedinUrl: null,
        businessEmail: null,
      },
    },
  });
});

test("accepts an empty body without changes", () => {
  expect(validateUpdateMe({})).toEqual({ value: {} });
});

test("ignores remove_image values and nested information", () => {
  expect(validateUpdateMe({ remove_image: "false" })).toEqual({ value: {} });
  expect(validateUpdateMe({ information: { full_name: "John" } })).toEqual({ value: {} });
});

test("rejects a body that is not an object", () => {
  expectCode(null, "INVALID_FIELD");
  expectCode([], "INVALID_FIELD");
  expectCode("body", "INVALID_FIELD");
});

test("rejects information fields with the wrong type", () => {
  expectCode({ full_name: 7 }, "INVALID_FIELD");
  expectCode({ phone: true }, "INVALID_FIELD");
  expectCode({ country: {} }, "INVALID_FIELD");
  expectCode({ github_url: 1 }, "INVALID_FIELD");
  expectCode({ gitlab_url: 1 }, "INVALID_FIELD");
  expectCode({ linkedin_url: 1 }, "INVALID_FIELD");
  expectCode({ business_email: 1 }, "INVALID_FIELD");
});

test("rejects information fields that exceed their column length", () => {
  expectCode({ full_name: "a".repeat(256) }, "INVALID_FIELD");
  expectCode({ country: "a".repeat(51) }, "INVALID_FIELD");
});

test("rejects a blank country", () => {
  expectCode({ country: "   " }, "INVALID_FIELD");
});

test("rejects invalid usernames", () => {
  expectCode({ username: "" }, "INVALID_USERNAME");
  expectCode({ username: "a".repeat(40) }, "INVALID_USERNAME");
  expectCode({ username: "john_doe" }, "INVALID_USERNAME");
  expectCode({ username: "-john" }, "INVALID_USERNAME");
  expectCode({ username: "john--doe" }, "INVALID_USERNAME");
  expectCode({ username: 7 }, "INVALID_USERNAME");
});

test("rejects invalid account and business emails", () => {
  expectCode({ email: "not-an-email" }, "INVALID_EMAIL");
  expectCode({ email: `${"a".repeat(320)}@example.com` }, "INVALID_EMAIL");
  expectCode({ email: 7 }, "INVALID_EMAIL");
  expectCode({ business_email: "not-an-email" }, "INVALID_EMAIL");
  expectCode({ business_email: `${"a".repeat(320)}@example.com` }, "INVALID_EMAIL");
});

test("rejects weak passwords", () => {
  expectCode({ password: "short1!" }, "MSG-3");
  expectCode({ password: "password1!" }, "MSG-3");
  expectCode({ password: "Password!!" }, "MSG-3");
  expectCode({ password: "Password11" }, "MSG-3");
  expectCode({ password: 7 }, "MSG-3");
});

test("rejects blank names and names with control characters", () => {
  expectCode({ full_name: "   " }, "INVALID_NAME");
  expectCode({ full_name: "John\u0000Doe" }, "INVALID_NAME");
});

test("rejects phone values with an invalid format", () => {
  expectCode({ phone: "not-a-phone" }, "INVALID_FORMAT");
  expectCode({ phone: "+123456789012345678" }, "INVALID_FORMAT");
});

test("rejects urls that are not absolute or are too long", () => {
  expectCode({ github_url: "/john" }, "INVALID_URL");
  expectCode({ gitlab_url: "not a url" }, "INVALID_URL");
  expectCode({ linkedin_url: `https://linkedin.com/in/${"a".repeat(2048)}` }, "INVALID_URL");
  expectCode({ daily_dev_url: "/john" }, "INVALID_URL");
});

test("rejects an invalid remove_image flag", () => {
  expectCode({ remove_image: "yes" }, "INVALID_FIELD");
  expectCode({ remove_image: true }, "INVALID_FIELD");
});

test("reports invalid fields before field-specific errors", () => {
  expectCode({ username: "bad_name", full_name: 7 }, "INVALID_FIELD");
  expectCode({ username: "bad_name", email: "bad" }, "INVALID_USERNAME");
  expectCode({ email: "bad", password: "weak" }, "INVALID_EMAIL");
  expectCode({ password: "weak", full_name: " " }, "MSG-3");
});

test("only includes provided fields in the value", () => {
  expect(validateUpdateMe({ username: "john" })).toEqual({ value: { username: "john" } });
  expect(validateUpdateMe({ phone: null })).toEqual({
    value: { information: { phone: null } },
  });
});

test("validateImage maps JPEG, PNG and WebP magic bytes", () => {
  expect(validateImage(jpeg)).toEqual({
    value: { buffer: jpeg, extension: "jpg", contentType: "image/jpeg" },
  });
  expect(validateImage(png)).toEqual({
    value: { buffer: png, extension: "png", contentType: "image/png" },
  });
  expect(validateImage(webp)).toEqual({
    value: { buffer: webp, extension: "webp", contentType: "image/webp" },
  });
  expect(validateImage(undefined)).toEqual({ value: null });
});

test("validateImage rejects unsupported, empty and oversized files", () => {
  const oversized = Buffer.concat([png, Buffer.alloc(5 * 1024 * 1024, 0)]);
  for (const data of [
    Buffer.from("%PDF-1.7"),
    Buffer.from("<svg></svg>"),
    Buffer.alloc(0),
    oversized,
  ]) {
    expect(validateImage(data)).toEqual({
      error: expect.objectContaining({ code: "INVALID_IMAGE", httpStatus: 400 }),
    });
  }
});

test("isValidUserId accepts a well-formed UUID and rejects other values", () => {
  expect(isValidUserId("2f1c9f2e-0c3b-4a1e-9a1e-3b1e3a1e3a1e")).toBe(true);
  expect(isValidUserId("user-id")).toBe(false);
});
