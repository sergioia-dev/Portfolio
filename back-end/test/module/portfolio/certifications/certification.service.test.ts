import type CertificationRepository from "../../../../src/module/portfolio/certifications/repository/certification.repository";
import CertificationService from "../../../../src/module/portfolio/certifications/service/certification.service";
import type Certification from "../../../../src/shared/database/certification/certification.entity";
import type Language from "../../../../src/shared/database/language/language.entity";
import type User from "../../../../src/shared/database/user/user.entity";

const CERTIFICATION_ID = "2f1c9f2e-0c3b-4a1e-9a1e-3b1e3a1e3a1e";
const USER_ID = "6c1e9a1e-3b1e-4a1e-9a1e-2f1c9f2e0c3b";
const LANGUAGE_ID = "9a1e3b1e-2f1c-4a1e-8a1e-6c1e9a1e3b1e";
const OLD_URL = "https://storage.googleapis.com/bucket/old.pdf";
const NEW_URL = "https://storage.googleapis.com/bucket/new.pdf";
const pdf = Buffer.from("%PDF-1.7\nbody");
const translations = [{ language: "ES", title: " React ", description: " Advanced " }];
const languages = [{ id: LANGUAGE_ID, name: "ES" }] as Language[];

const buildCertification = (overrides: Partial<Certification> = {}): Certification =>
  ({
    id: CERTIFICATION_ID,
    userId: USER_ID,
    documentUrl: OLD_URL,
    translations: [
      { id: CERTIFICATION_ID, languageId: LANGUAGE_ID, title: "React", description: "Advanced" },
    ],
    ...overrides,
  }) as Certification;

const buildRepository = () => ({
  findLanguages: jest.fn(async () => languages),
  findById: jest.fn(),
  findByUserAndTitle: jest.fn(),
  create: jest.fn(),
  saveFields: jest.fn(),
  saveTranslations: jest.fn(),
  hardDelete: jest.fn(),
  findPage: jest.fn(),
  findOneForUser: jest.fn(),
  findUser: jest.fn(),
});

const buildStorage = () => ({
  createObject: jest.fn(async () => NEW_URL),
  deleteObject: jest.fn(async () => undefined),
});

const buildService = () => {
  const repository = buildRepository();
  const storage = buildStorage();
  return {
    repository,
    storage,
    service: new CertificationService(repository as unknown as CertificationRepository, storage),
  };
};

test("create stores the document and returns the translations", async () => {
  const { repository, storage, service } = buildService();
  repository.findByUserAndTitle.mockResolvedValue(null);
  repository.create.mockImplementation(async (input: unknown) => ({
    ...(input as object),
    translations: [],
  }));

  const result = await service.create(USER_ID, { translations }, pdf);

  expect(storage.createObject).toHaveBeenCalledWith(
    expect.stringMatching(new RegExp(`^${USER_ID}/certifications/[0-9a-f-]+\\.pdf$`)),
    pdf,
    "application/pdf",
    "attachment",
  );
  expect(repository.findByUserAndTitle).toHaveBeenCalledWith(
    USER_ID,
    LANGUAGE_ID,
    "React",
    undefined,
  );
  expect(repository.saveTranslations).toHaveBeenCalledWith(expect.any(String), [
    { languageId: LANGUAGE_ID, title: "React", description: "Advanced" },
  ]);
  expect(result).toMatchObject({
    documentUrl: NEW_URL,
    translations: [{ language: "ES", title: "React", description: "Advanced" }],
  });
});

test("create rejects an unknown language before uploading", async () => {
  const { storage, service } = buildService();

  await expect(
    service.create(
      USER_ID,
      { translations: [{ language: "FR", title: "A", description: "B" }] },
      pdf,
    ),
  ).rejects.toMatchObject({ code: "MSG-6", httpStatus: 400 });
  expect(storage.createObject).not.toHaveBeenCalled();
});

test("create rejects an existing title before uploading", async () => {
  const { repository, storage, service } = buildService();
  repository.findByUserAndTitle.mockResolvedValue({ id: "other" });

  await expect(service.create(USER_ID, { translations }, pdf)).rejects.toMatchObject({
    code: "MSG-13",
    httpStatus: 409,
  });
  expect(storage.createObject).not.toHaveBeenCalled();
  expect(repository.create).not.toHaveBeenCalled();
});

test("create maps a unique violation to MSG-13 and removes the upload", async () => {
  const { repository, storage, service } = buildService();
  repository.findByUserAndTitle.mockResolvedValue(null);
  repository.saveTranslations.mockRejectedValue({ code: "23505" });

  await expect(service.create(USER_ID, { translations }, pdf)).rejects.toMatchObject({
    code: "MSG-13",
  });
  expect(storage.deleteObject).toHaveBeenCalledWith("new.pdf");
});

test("create rethrows other failures after removing the upload", async () => {
  const { repository, storage, service } = buildService();
  repository.findByUserAndTitle.mockResolvedValue(null);
  repository.create.mockRejectedValue(new Error("boom"));

  await expect(service.create(USER_ID, { translations }, pdf)).rejects.toThrow("boom");
  expect(storage.deleteObject).toHaveBeenCalledWith("new.pdf");
});

test("create rejects invalid parts before touching storage", async () => {
  const { repository, storage, service } = buildService();

  await expect(service.create(USER_ID, { translations: [] }, pdf)).rejects.toMatchObject({
    code: "MISSING_FIELD",
  });
  expect(repository.findByUserAndTitle).not.toHaveBeenCalled();
  expect(storage.createObject).not.toHaveBeenCalled();
});

test("update changes the translations and keeps the existing document", async () => {
  const { repository, storage, service } = buildService();
  repository.findById.mockResolvedValue(buildCertification());
  repository.findByUserAndTitle.mockResolvedValue(null);

  const result = await service.update(USER_ID, CERTIFICATION_ID, {
    translations: [{ language: "es", title: "React Advanced", description: "Expert" }],
  });

  expect(repository.saveTranslations).toHaveBeenCalledWith(CERTIFICATION_ID, [
    { languageId: LANGUAGE_ID, title: "React Advanced", description: "Expert" },
  ]);
  expect(repository.saveFields).not.toHaveBeenCalled();
  expect(storage.createObject).not.toHaveBeenCalled();
  expect(storage.deleteObject).not.toHaveBeenCalled();
  expect(result).toMatchObject({
    documentUrl: OLD_URL,
    translations: [{ language: "ES", title: "React Advanced", description: "Expert" }],
  });
});

test("update replaces the document and removes the old one", async () => {
  const { repository, storage, service } = buildService();
  repository.findById.mockResolvedValue(buildCertification());

  const result = await service.update(USER_ID, CERTIFICATION_ID, {}, pdf);

  expect(storage.createObject).toHaveBeenCalled();
  expect(repository.saveFields).toHaveBeenCalledWith(CERTIFICATION_ID, {
    documentUrl: NEW_URL,
  });
  expect(repository.saveTranslations).not.toHaveBeenCalled();
  expect(storage.deleteObject).toHaveBeenCalledWith("old.pdf");
  expect(result.documentUrl).toBe(NEW_URL);
});

test("update rejects a title owned by another certification of the same language", async () => {
  const { repository, storage, service } = buildService();
  repository.findById.mockResolvedValue(buildCertification());
  repository.findByUserAndTitle.mockResolvedValue({ id: "other" });

  await expect(service.update(USER_ID, CERTIFICATION_ID, { translations })).rejects.toMatchObject({
    code: "MSG-13",
  });
  expect(storage.createObject).not.toHaveBeenCalled();
  expect(repository.saveTranslations).not.toHaveBeenCalled();
});

test("update cleans up a newly uploaded document when saving fails", async () => {
  const { repository, storage, service } = buildService();
  repository.findById.mockResolvedValue(buildCertification());
  repository.saveFields.mockRejectedValue({ code: "23505" });

  await expect(service.update(USER_ID, CERTIFICATION_ID, {}, pdf)).rejects.toMatchObject({
    code: "MSG-13",
  });
  expect(storage.deleteObject).toHaveBeenCalledWith("new.pdf");
  expect(storage.deleteObject).toHaveBeenCalledTimes(1);
});

test("update rethrows other failures after removing the upload", async () => {
  const { repository, storage, service } = buildService();
  repository.findById.mockResolvedValue(buildCertification());
  repository.saveTranslations.mockRejectedValue(new Error("boom"));

  await expect(service.update(USER_ID, CERTIFICATION_ID, { translations }, pdf)).rejects.toThrow(
    "boom",
  );
  expect(storage.deleteObject).toHaveBeenCalledWith("new.pdf");
});

test("update rejects a malformed id, a missing certification and a foreign certification", async () => {
  const { repository, service } = buildService();

  await expect(service.update(USER_ID, "nope", { translations })).rejects.toMatchObject({
    code: "INVALID_ID",
  });

  repository.findById.mockResolvedValue(null);
  await expect(service.update(USER_ID, CERTIFICATION_ID, { translations })).rejects.toMatchObject({
    code: "MSG-10",
  });

  repository.findById.mockResolvedValue(buildCertification({ userId: "other-user" }));
  await expect(service.update(USER_ID, CERTIFICATION_ID, { translations })).rejects.toMatchObject({
    code: "MSG-10",
  });
});

test("update requires translations or a document", async () => {
  const { repository, service } = buildService();
  repository.findById.mockResolvedValue(buildCertification());

  await expect(service.update(USER_ID, CERTIFICATION_ID, {})).rejects.toMatchObject({
    code: "MISSING_FIELD",
  });
});

test("remove hard-deletes the row and then the document", async () => {
  const { repository, storage, service } = buildService();
  repository.findById.mockResolvedValue(buildCertification());

  await service.remove(USER_ID, CERTIFICATION_ID);

  expect(repository.hardDelete).toHaveBeenCalledWith(CERTIFICATION_ID);
  expect(storage.deleteObject).toHaveBeenCalledWith("old.pdf");
});

test("remove logs an orphaned document instead of failing", async () => {
  const { repository, storage, service } = buildService();
  repository.findById.mockResolvedValue(buildCertification());
  storage.deleteObject.mockRejectedValue(new Error("storage down"));
  const consoleError = jest.spyOn(console, "error").mockImplementation(() => undefined);

  await expect(service.remove(USER_ID, CERTIFICATION_ID)).resolves.toBeUndefined();

  expect(consoleError).toHaveBeenCalled();
  consoleError.mockRestore();
});

test("remove rejects a missing or foreign certification", async () => {
  const { repository, service } = buildService();
  repository.findById.mockResolvedValue(null);

  await expect(service.remove(USER_ID, CERTIFICATION_ID)).rejects.toMatchObject({
    code: "MSG-10",
  });

  repository.findById.mockResolvedValue(buildCertification({ userId: "other-user" }));
  await expect(service.remove(USER_ID, CERTIFICATION_ID)).rejects.toMatchObject({
    code: "MSG-10",
  });
  expect(repository.hardDelete).not.toHaveBeenCalled();
});

test("list returns a page in the requested language", async () => {
  const { repository, service } = buildService();
  repository.findUser.mockResolvedValue({ id: USER_ID, deletedAt: null } as User);
  repository.findPage.mockResolvedValue({ items: [buildCertification()], total: 1 });

  await expect(service.list(USER_ID, { language: "es", page: "2", limit: "10" })).resolves.toEqual({
    items: [
      {
        id: CERTIFICATION_ID,
        documentUrl: OLD_URL,
        translation: { language: "ES", title: "React", description: "Advanced" },
      },
    ],
    total: 1,
    page: 2,
    limit: 10,
  });
  expect(repository.findPage).toHaveBeenCalledWith(USER_ID, {
    languageId: LANGUAGE_ID,
    page: 2,
    limit: 10,
  });
});

test("list rejects a missing language or an unknown one", async () => {
  const { repository, service } = buildService();
  repository.findUser.mockResolvedValue({ id: USER_ID, deletedAt: null } as User);

  await expect(service.list(USER_ID, {})).rejects.toMatchObject({ code: "MISSING_FIELD" });
  await expect(service.list(USER_ID, { language: "FR" })).rejects.toMatchObject({ code: "MSG-6" });
  expect(repository.findPage).not.toHaveBeenCalled();
});

test("list rejects a malformed user id", async () => {
  const { repository, service } = buildService();

  await expect(service.list("nope", { language: "ES" })).rejects.toMatchObject({
    code: "INVALID_USER_ID",
  });
  expect(repository.findUser).not.toHaveBeenCalled();
});

test("list rejects a missing or deleted user", async () => {
  const { repository, service } = buildService();

  repository.findUser.mockResolvedValue(null);
  await expect(service.list(USER_ID, { language: "ES" })).rejects.toMatchObject({ code: "MSG-4" });

  repository.findUser.mockResolvedValue({ id: USER_ID, deletedAt: new Date() } as User);
  await expect(service.list(USER_ID, { language: "ES" })).rejects.toMatchObject({ code: "MSG-4" });
});

test("list rejects invalid pagination", async () => {
  const { repository, service } = buildService();
  repository.findUser.mockResolvedValue({ id: USER_ID, deletedAt: null } as User);

  await expect(service.list(USER_ID, { language: "ES", limit: "1000" })).rejects.toMatchObject({
    code: "INVALID_QUERY_PARAM",
  });
  expect(repository.findPage).not.toHaveBeenCalled();
});

test("get returns a certification of the user in the requested language", async () => {
  const { repository, service } = buildService();
  repository.findUser.mockResolvedValue({ id: USER_ID, deletedAt: null } as User);
  repository.findOneForUser.mockResolvedValue(buildCertification());

  await expect(service.get(USER_ID, CERTIFICATION_ID, { language: "ES" })).resolves.toEqual({
    id: CERTIFICATION_ID,
    documentUrl: OLD_URL,
    translation: { language: "ES", title: "React", description: "Advanced" },
  });
  expect(repository.findOneForUser).toHaveBeenCalledWith(USER_ID, CERTIFICATION_ID, LANGUAGE_ID);
});

test("get rejects a malformed user or certification id", async () => {
  const { repository, service } = buildService();
  repository.findUser.mockResolvedValue({ id: USER_ID, deletedAt: null } as User);

  await expect(service.get("nope", CERTIFICATION_ID, { language: "ES" })).rejects.toMatchObject({
    code: "INVALID_USER_ID",
  });
  await expect(service.get(USER_ID, "nope", { language: "ES" })).rejects.toMatchObject({
    code: "INVALID_CERTIFICATION_ID",
  });
});

test("get rejects a missing user or certification", async () => {
  const { repository, service } = buildService();

  repository.findUser.mockResolvedValue(null);
  await expect(service.get(USER_ID, CERTIFICATION_ID, { language: "ES" })).rejects.toMatchObject({
    code: "MSG-4",
  });

  repository.findUser.mockResolvedValue({ id: USER_ID, deletedAt: null } as User);
  repository.findOneForUser.mockResolvedValue(null);
  await expect(service.get(USER_ID, CERTIFICATION_ID, { language: "ES" })).rejects.toMatchObject({
    code: "MSG-10",
  });
});
