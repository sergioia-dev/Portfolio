import type { DataSource, FindOperator, FindOptionsWhere } from "typeorm";
import CertificationRepository from "../../../../src/module/portfolio/certifications/repository/certification.repository";
import Certification from "../../../../src/shared/database/certification/certification.entity";
import CertificationTranslation from "../../../../src/shared/database/certification/certification_translation.entity";
import Language from "../../../../src/shared/database/language/language.entity";
import User from "../../../../src/shared/database/user/user.entity";

const CERTIFICATION_ID = "2f1c9f2e-0c3b-4a1e-9a1e-3b1e3a1e3a1e";
const USER_ID = "6c1e9a1e-3b1e-4a1e-9a1e-2f1c9f2e0c3b";
const LANGUAGE_ID = "9a1e3b1e-2f1c-4a1e-8a1e-6c1e9a1e3b1e";
const certification = {
  id: CERTIFICATION_ID,
  userId: USER_ID,
  documentUrl: "https://storage.googleapis.com/bucket/old.pdf",
} as Certification;
const buildRepository = () => {
  const certificationQuery = {
    findOne: jest.fn(),
    create: jest.fn((input: unknown) => input),
    save: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
    createQueryBuilder: jest.fn(),
  };
  const translationQuery = {
    findOne: jest.fn(),
    create: jest.fn((input: unknown) => input),
    save: jest.fn(),
    delete: jest.fn(),
  };
  const builder = {
    innerJoinAndSelect: jest.fn(),
    where: jest.fn(),
    orderBy: jest.fn(),
    addOrderBy: jest.fn(),
    skip: jest.fn(),
    take: jest.fn(),
    getManyAndCount: jest.fn(),
  };
  for (const method of [
    "innerJoinAndSelect",
    "where",
    "orderBy",
    "addOrderBy",
    "skip",
    "take",
  ] as const) {
    builder[method].mockReturnValue(builder);
  }
  certificationQuery.createQueryBuilder.mockReturnValue(builder);
  const languageQuery = { find: jest.fn() };
  const userQuery = { findOne: jest.fn() };
  const repositories: Record<string, unknown> = {
    [Certification.name]: certificationQuery,
    [CertificationTranslation.name]: translationQuery,
    [Language.name]: languageQuery,
    [User.name]: userQuery,
  };
  const dataSource = {
    getRepository: jest.fn((entity: { name: string }) => repositories[entity.name]),
  };
  return {
    builder,
    certificationQuery,
    translationQuery,
    languageQuery,
    userQuery,
    repository: new CertificationRepository(dataSource as unknown as DataSource),
  };
};

test("findLanguages lists every language alphabetically", async () => {
  const { languageQuery, repository } = buildRepository();
  const languages = [{ id: LANGUAGE_ID, name: "EN" }] as Language[];
  languageQuery.find.mockResolvedValue(languages);

  await expect(repository.findLanguages()).resolves.toBe(languages);
  expect(languageQuery.find).toHaveBeenCalledWith({ order: { name: "ASC" } });
});

test("findById loads the translations", async () => {
  const { certificationQuery, repository } = buildRepository();
  certificationQuery.findOne.mockResolvedValue(certification);

  await expect(repository.findById(CERTIFICATION_ID)).resolves.toBe(certification);
  expect(certificationQuery.findOne).toHaveBeenCalledWith({
    where: { id: CERTIFICATION_ID },
    relations: { translations: true },
  });
});

test("findByUserAndTitle compares titles case-insensitively", async () => {
  const { translationQuery, repository } = buildRepository();
  translationQuery.findOne.mockResolvedValue(null);

  await repository.findByUserAndTitle(USER_ID, LANGUAGE_ID, "React");

  const where = translationQuery.findOne.mock.calls[0][0]
    .where as FindOptionsWhere<CertificationTranslation>;
  const title = where.title as FindOperator<string>;
  const getSql = (title as unknown as { _getSql: (alias: string) => string })._getSql;
  expect(where.languageId).toBe(LANGUAGE_ID);
  expect(where.certification).toEqual({ userId: USER_ID });
  expect(getSql("translation.title")).toBe("LOWER(translation.title) = LOWER(:title)");
  expect(
    (title as unknown as { objectLiteralParameters: unknown }).objectLiteralParameters,
  ).toEqual({ title: "React" });
  expect(where.id).toBeUndefined();
});

test("findByUserAndTitle excludes the certification being updated", async () => {
  const { translationQuery, repository } = buildRepository();
  translationQuery.findOne.mockResolvedValue(null);

  await repository.findByUserAndTitle(USER_ID, LANGUAGE_ID, "React", CERTIFICATION_ID);

  const where = translationQuery.findOne.mock.calls[0][0]
    .where as FindOptionsWhere<CertificationTranslation>;
  expect(where.id).toMatchObject({ type: "not", value: CERTIFICATION_ID });
});

test("create persists a new certification row", async () => {
  const { certificationQuery, repository } = buildRepository();
  certificationQuery.save.mockResolvedValue(certification);

  await expect(
    repository.create({
      id: CERTIFICATION_ID,
      userId: USER_ID,
      documentUrl: certification.documentUrl,
    }),
  ).resolves.toBe(certification);

  expect(certificationQuery.create).toHaveBeenCalledWith({
    id: CERTIFICATION_ID,
    userId: USER_ID,
    documentUrl: certification.documentUrl,
  });
  expect(certificationQuery.save).toHaveBeenCalledWith(certification);
});

test("saveTranslations upserts the rows and prunes the removed languages", async () => {
  const { translationQuery, repository } = buildRepository();

  await repository.saveTranslations(CERTIFICATION_ID, [
    { languageId: LANGUAGE_ID, title: "React", description: "Advanced" },
  ]);

  expect(translationQuery.create).toHaveBeenCalledWith({
    id: CERTIFICATION_ID,
    languageId: LANGUAGE_ID,
    title: "React",
    description: "Advanced",
  });
  expect(translationQuery.delete).toHaveBeenCalledWith({
    id: CERTIFICATION_ID,
    languageId: expect.objectContaining({ type: "not" }),
  });
});

test("saveFields updates only the given columns", async () => {
  const { certificationQuery, repository } = buildRepository();

  await repository.saveFields(CERTIFICATION_ID, { documentUrl: "https://new.pdf" });

  expect(certificationQuery.update).toHaveBeenCalledWith(
    { id: CERTIFICATION_ID },
    { documentUrl: "https://new.pdf" },
  );
});

test("hardDelete removes the row by id", async () => {
  const { certificationQuery, repository } = buildRepository();

  await repository.hardDelete(CERTIFICATION_ID);

  expect(certificationQuery.delete).toHaveBeenCalledWith({ id: CERTIFICATION_ID });
});

test("findPage paginates the requested language in title and id order", async () => {
  const { builder, certificationQuery, repository } = buildRepository();
  builder.getManyAndCount.mockResolvedValue([[certification], 1]);

  await expect(
    repository.findPage(USER_ID, { languageId: LANGUAGE_ID, page: 3, limit: 10 }),
  ).resolves.toEqual({ items: [certification], total: 1 });

  expect(certificationQuery.createQueryBuilder).toHaveBeenCalledWith("certification");
  expect(builder.innerJoinAndSelect).toHaveBeenCalledWith(
    "certification.translations",
    "translation",
    "translation.languageId = :languageId",
    { languageId: LANGUAGE_ID },
  );
  expect(builder.where).toHaveBeenCalledWith("certification.userId = :userId", {
    userId: USER_ID,
  });
  expect(builder.orderBy).toHaveBeenCalledWith("translation.title", "ASC");
  expect(builder.addOrderBy).toHaveBeenCalledWith("certification.id", "ASC");
  expect(builder.skip).toHaveBeenCalledWith(20);
  expect(builder.take).toHaveBeenCalledWith(10);
});

test("findOneForUser scopes the lookup to the owner and language", async () => {
  const { certificationQuery, repository } = buildRepository();
  certificationQuery.findOne.mockResolvedValue(certification);

  await expect(repository.findOneForUser(USER_ID, CERTIFICATION_ID, LANGUAGE_ID)).resolves.toBe(
    certification,
  );
  expect(certificationQuery.findOne).toHaveBeenCalledWith({
    where: { id: CERTIFICATION_ID, userId: USER_ID, translations: { languageId: LANGUAGE_ID } },
    relations: { translations: true },
  });
});

test("findUser reads from the user repository", async () => {
  const { userQuery, repository } = buildRepository();
  const user = { id: USER_ID, deletedAt: null } as User;
  userQuery.findOne.mockResolvedValue(user);

  await expect(repository.findUser(USER_ID)).resolves.toBe(user);
  expect(userQuery.findOne).toHaveBeenCalledWith({ where: { id: USER_ID } });
});
