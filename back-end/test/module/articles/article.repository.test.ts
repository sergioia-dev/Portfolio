import type { DataSource } from "typeorm";
import { In, Not } from "typeorm";
import ArticleRepository from "../../../src/module/articles/repository/article.repository";
import Article from "../../../src/shared/database/article/article.entity";
import ArticleTranslation from "../../../src/shared/database/article/article_translation.entity";
import Language from "../../../src/shared/database/language/language.entity";
import Tag from "../../../src/shared/database/tag/tag.entity";
import User from "../../../src/shared/database/user/user.entity";

const ARTICLE_ID = "2f1c9f2e-0c3b-4a1e-9a1e-3b1e3a1e3a1e";
const USER_ID = "6c1e9a1e-3b1e-4a1e-9a1e-2f1c9f2e0c3b";
const TAG_ID = "9a1e3b1e-3a1e-4a1e-9a1e-2f1c9f2e0c3b";
const OTHER_TAG_ID = "b1b1b1b1-b1b1-4b1b-8b1b-b1b1b1b1b1b1";
const LANGUAGE_ID = "language-en";
const UPDATED_AT = new Date("2025-01-01T00:00:00.000Z");
const IMAGE_URL = "https://cdn.example.com/article.webp";

const translation = () => ({
  languageId: LANGUAGE_ID,
  title: "Title",
  description: "Description",
  rawMarkdown: "# Hi",
  renderedHtml: "<h1>Hi</h1>",
  updatedAt: UPDATED_AT,
});

const createRepositories = () => {
  const add = jest.fn();
  const addAndRemove = jest.fn();
  const queryBuilder: Record<string, jest.Mock> = {};
  for (const method of [
    "innerJoinAndSelect",
    "leftJoinAndSelect",
    "where",
    "andWhere",
    "orderBy",
    "addOrderBy",
    "skip",
    "take",
    "select",
    "from",
    "subQuery",
  ]) {
    queryBuilder[method] = jest.fn(() => queryBuilder);
  }
  queryBuilder.getQuery = jest.fn(() => "SELECT 1");
  queryBuilder.getManyAndCount = jest.fn().mockResolvedValue([[{ id: ARTICLE_ID }], 1]);
  queryBuilder.relation = jest.fn().mockReturnValue({
    of: jest.fn().mockReturnValue({ add, addAndRemove }),
  });
  const repositories = {
    [Language.name]: {
      find: jest.fn().mockResolvedValue([{ id: LANGUAGE_ID, name: "EN" }]),
    },
    [User.name]: { findOne: jest.fn().mockResolvedValue({ id: USER_ID }) },
    [Tag.name]: { find: jest.fn().mockResolvedValue([{ id: TAG_ID, name: "TypeScript" }]) },
    [Article.name]: {
      findOne: jest.fn().mockResolvedValue({ id: ARTICLE_ID }),
      findAndCount: jest.fn().mockResolvedValue([[{ id: ARTICLE_ID }], 1]),
      create: jest.fn((input) => input),
      save: jest.fn(async (input) => input),
      update: jest.fn(async () => ({ affected: 1 })),
      createQueryBuilder: jest.fn().mockReturnValue(queryBuilder),
    },
    [ArticleTranslation.name]: {
      create: jest.fn((input) => input),
      save: jest.fn(async (input) => input),
      delete: jest.fn(async () => ({ affected: 0 })),
    },
  };
  const getRepository = jest.fn((entity: { name: string }) => repositories[entity.name]);
  const dataSource = {
    getRepository,
    transaction: jest.fn(async (run: (manager: unknown) => unknown) => run({ getRepository })),
  } as unknown as DataSource;

  return {
    repository: new ArticleRepository(dataSource),
    repositories,
    queryBuilder,
    add,
    addAndRemove,
  };
};

test("findLanguages reads the language catalog", async () => {
  const { repository, repositories } = createRepositories();

  await expect(repository.findLanguages()).resolves.toEqual([{ id: LANGUAGE_ID, name: "EN" }]);
  expect(repositories[Language.name].find).toHaveBeenCalledWith();
});

test("findUser returns the user", async () => {
  const { repository, repositories } = createRepositories();

  await expect(repository.findUser(USER_ID)).resolves.toEqual({ id: USER_ID });
  expect(repositories[User.name].findOne).toHaveBeenCalledWith({ where: { id: USER_ID } });
});

test("findTags only reads the tags owned by the user", async () => {
  const { repository, repositories } = createRepositories();

  await repository.findTags(USER_ID, [TAG_ID]);

  expect(repositories[Tag.name].find).toHaveBeenCalledWith({
    where: { id: In([TAG_ID]), userId: USER_ID },
  });
});

test("findById only loads active articles with translations and tags", async () => {
  const { repository, repositories } = createRepositories();

  await repository.findById(ARTICLE_ID);

  expect(repositories[Article.name].findOne).toHaveBeenCalledWith({
    where: { id: ARTICLE_ID, isDeleted: false },
    relations: { translations: true, tags: true },
  });
});

test("findOwned loads soft deleted articles too", async () => {
  const { repository, repositories } = createRepositories();

  await repository.findOwned(ARTICLE_ID, USER_ID);

  expect(repositories[Article.name].findOne).toHaveBeenCalledWith({
    where: { id: ARTICLE_ID, user: { id: USER_ID } },
    relations: { translations: true, tags: true },
  });
});

test("create saves the article, its translations and its tags", async () => {
  const { repository, repositories, add } = createRepositories();

  await repository.create({
    id: ARTICLE_ID,
    userId: USER_ID,
    imageUrl: IMAGE_URL,
    parentId: null,
    tagIds: [TAG_ID],
    translations: [translation()],
  });

  const articleRepository = repositories[Article.name];
  expect(articleRepository.create).toHaveBeenCalledWith({
    id: ARTICLE_ID,
    userId: USER_ID,
    imageUrl: IMAGE_URL,
    parentId: null,
  });
  expect(articleRepository.save).toHaveBeenCalledTimes(1);
  expect(repositories[ArticleTranslation.name].save).toHaveBeenCalledWith([
    { id: ARTICLE_ID, ...translation() },
  ]);
  expect(repositories[ArticleTranslation.name].delete).toHaveBeenCalledWith({
    id: ARTICLE_ID,
    languageId: Not(In([LANGUAGE_ID])),
  });
  expect(add).toHaveBeenCalledWith([TAG_ID]);
});

test("create stores no tags when the list is empty", async () => {
  const { repository, queryBuilder, add } = createRepositories();

  await repository.create({
    id: ARTICLE_ID,
    userId: USER_ID,
    imageUrl: IMAGE_URL,
    parentId: null,
    tagIds: [],
    translations: [translation()],
  });

  expect(queryBuilder.relation).not.toHaveBeenCalled();
  expect(add).not.toHaveBeenCalled();
});

test("update replaces the translations and diffs the tags", async () => {
  const { repository, repositories, queryBuilder, addAndRemove } = createRepositories();
  (repositories[Article.name] as { findOne: jest.Mock }).findOne.mockResolvedValue({
    id: ARTICLE_ID,
    tags: [{ id: OTHER_TAG_ID }],
  });

  await repository.update(ARTICLE_ID, [translation()], [TAG_ID], null, IMAGE_URL);

  expect(repositories[ArticleTranslation.name].save).toHaveBeenCalledWith([
    { id: ARTICLE_ID, ...translation() },
  ]);
  expect(repositories[Article.name].update).toHaveBeenCalledWith(
    { id: ARTICLE_ID },
    { imageUrl: IMAGE_URL, parentId: null },
  );
  expect(queryBuilder.relation).toHaveBeenCalledWith(Article, "tags");
  expect(addAndRemove).toHaveBeenCalledWith([TAG_ID], [OTHER_TAG_ID]);
});

test("update skips the tag relation when nothing changed", async () => {
  const { repository, repositories, queryBuilder, addAndRemove } = createRepositories();
  (repositories[Article.name] as { findOne: jest.Mock }).findOne.mockResolvedValue({
    id: ARTICLE_ID,
    tags: [{ id: TAG_ID }],
  });

  await repository.update(ARTICLE_ID, [translation()], [TAG_ID], null, IMAGE_URL);

  expect(queryBuilder.relation).not.toHaveBeenCalled();
  expect(addAndRemove).not.toHaveBeenCalled();
  expect(repositories[Article.name].update).toHaveBeenCalledWith(
    { id: ARTICLE_ID },
    { imageUrl: IMAGE_URL, parentId: null },
  );
});

test("softDelete flips the deletion flags", async () => {
  const { repository, repositories } = createRepositories();

  await repository.softDelete(ARTICLE_ID);

  expect(repositories[Article.name].update).toHaveBeenCalledWith(
    { id: ARTICLE_ID },
    { isDeleted: true, deletedAt: expect.any(Date) },
  );
});

test("findReadOne filters by owner, article, language and active state", async () => {
  const { repository, repositories } = createRepositories();

  await repository.findReadOne(USER_ID, ARTICLE_ID, LANGUAGE_ID);

  expect(repositories[Article.name].findOne).toHaveBeenCalledWith({
    where: {
      id: ARTICLE_ID,
      isDeleted: false,
      user: { id: USER_ID },
      translations: { languageId: LANGUAGE_ID },
    },
    relations: { translations: true, tags: true },
  });
});

test("findReadPage pages the active articles of a user in one language", async () => {
  const { repository, queryBuilder } = createRepositories();

  await expect(
    repository.findReadPage(USER_ID, {
      languageId: LANGUAGE_ID,
      tagIds: [],
      match: null,
      includeChildren: false,
      limit: 20,
      page: 3,
      sort: "title_asc",
    }),
  ).resolves.toEqual({ items: [{ id: ARTICLE_ID }], total: 1 });
  expect(queryBuilder.innerJoinAndSelect).toHaveBeenCalledWith(
    "article.translations",
    "translation",
    "translation.languageId = :languageId",
    { languageId: LANGUAGE_ID },
  );
  expect(queryBuilder.andWhere).toHaveBeenCalledWith("article.userId = :userId", {
    userId: USER_ID,
  });
  expect(queryBuilder.orderBy).toHaveBeenCalledWith("translation.title", "ASC");
  expect(queryBuilder.skip).toHaveBeenCalledWith(40);
  expect(queryBuilder.take).toHaveBeenCalledWith(20);
});

test("findReadPage requires every selected tag", async () => {
  const { repository, queryBuilder } = createRepositories();

  await repository.findReadPage(USER_ID, {
    languageId: LANGUAGE_ID,
    tagIds: [TAG_ID, OTHER_TAG_ID],
    match: null,
    includeChildren: false,
    limit: 10,
    page: 1,
    sort: "updated_at_desc",
  });

  const tagFilters = queryBuilder.andWhere.mock.calls.filter(([clause]) =>
    String(clause).includes("EXISTS"),
  );
  expect(tagFilters).toHaveLength(2);
  expect(tagFilters[0][1]).toEqual({ tag_filter_0: TAG_ID });
  expect(tagFilters[1][1]).toEqual({ tag_filter_1: OTHER_TAG_ID });
  expect(queryBuilder.orderBy).toHaveBeenCalledWith("translation.updatedAt", "DESC");
});

test("findReadPage matches the translated title", async () => {
  const { repository, queryBuilder } = createRepositories();

  await repository.findReadPage(USER_ID, {
    languageId: LANGUAGE_ID,
    tagIds: [],
    match: "100%_off",
    includeChildren: false,
    limit: 10,
    page: 1,
    sort: "updated_at_desc",
  });

  expect(queryBuilder.andWhere).toHaveBeenCalledWith("translation.title ILIKE :match", {
    match: "%100\\%\\_off%",
  });
});

test("findReadPage supports ascending update order", async () => {
  const { repository, queryBuilder } = createRepositories();

  await repository.findReadPage(USER_ID, {
    languageId: LANGUAGE_ID,
    tagIds: [],
    match: null,
    includeChildren: false,
    limit: 20,
    page: 1,
    sort: "updated_at_asc",
  });

  expect(queryBuilder.orderBy).toHaveBeenCalledWith("translation.updatedAt", "ASC");
});
