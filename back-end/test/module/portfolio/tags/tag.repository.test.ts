import type { DataSource } from "typeorm";
import TagRepository from "../../../../src/module/portfolio/tags/repository/tag.repository";
import Article from "../../../../src/shared/database/article/article.entity";
import Project from "../../../../src/shared/database/project/project.entity";
import Tag from "../../../../src/shared/database/tag/tag.entity";
import User from "../../../../src/shared/database/user/user.entity";

const TAG_ID = "2f1c9f2e-0c3b-4a1e-9a1e-3b1e3a1e3a1e";
const USER_ID = "6c1e9a1e-3b1e-4a1e-9a1e-2f1c9f2e0c3b";

const createRepositories = () => {
  const tag = {
    findOne: jest.fn(),
    find: jest.fn(),
    count: jest.fn(),
    findAndCount: jest.fn(),
    create: jest.fn((input: unknown) => input),
    save: jest.fn(async (input: unknown) => input),
    update: jest.fn(async () => ({ affected: 1 })),
    delete: jest.fn(async () => ({ affected: 1 })),
  };
  const user = { findOne: jest.fn() };
  const project = { count: jest.fn().mockResolvedValue(0) };
  const articleQuery = {
    innerJoin: jest.fn(),
    where: jest.fn(),
    getCount: jest.fn().mockResolvedValue(0),
  };
  articleQuery.innerJoin.mockReturnValue(articleQuery);
  articleQuery.where.mockReturnValue(articleQuery);
  const article = { createQueryBuilder: jest.fn(() => articleQuery) };

  const repositories: Record<string, unknown> = {
    [Tag.name]: tag,
    [User.name]: user,
    [Project.name]: project,
    [Article.name]: article,
  };
  const manager = { update: jest.fn(async () => ({ affected: 1 })) };
  const transaction = jest.fn(async (run: (manager: unknown) => Promise<unknown>) => run(manager));
  const getRepository = jest.fn((entity: { name: string }) => repositories[entity.name]);
  const dataSource = { getRepository, transaction } as unknown as DataSource;

  return {
    repository: new TagRepository(dataSource),
    tag,
    user,
    project,
    article,
    articleQuery,
    getRepository,
    manager,
    transaction,
  };
};

test("findById looks a tag up by id", async () => {
  const { repository, tag, getRepository } = createRepositories();
  tag.findOne.mockResolvedValue({ id: TAG_ID });

  await expect(repository.findById(TAG_ID)).resolves.toEqual({ id: TAG_ID });
  expect(getRepository).toHaveBeenCalledWith(Tag);
  expect(tag.findOne).toHaveBeenCalledWith({ where: { id: TAG_ID } });
});

test("findByUserAndName compares names case-insensitively", async () => {
  const { repository, tag } = createRepositories();
  tag.findOne.mockResolvedValue(null);

  await repository.findByUserAndName(USER_ID, "React");

  const options = tag.findOne.mock.calls[0][0];
  expect(options.where.userId).toBe(USER_ID);
  expect(options.where.name).toBeDefined();
  expect(options.where.id).toBeUndefined();
});

test("findByUserAndName excludes the tag being updated", async () => {
  const { repository, tag } = createRepositories();
  tag.findOne.mockResolvedValue(null);

  await repository.findByUserAndName(USER_ID, "React", TAG_ID);

  expect(tag.findOne.mock.calls[0][0].where.id).toBeDefined();
});

test("create saves a new tag", async () => {
  const { repository, tag } = createRepositories();
  const input = {
    id: TAG_ID,
    name: "React",
    filterable: true,
    docsUrl: null,
    imageUrl: null,
    userId: USER_ID,
    order: 0,
  };

  await expect(repository.create(input)).resolves.toEqual(input);
  expect(tag.create).toHaveBeenCalledWith(input);
  expect(tag.save).toHaveBeenCalledWith(input);
});

test("saveFields updates the given columns", async () => {
  const { repository, tag } = createRepositories();
  const changes = {
    name: "Vue",
    filterable: false,
    docsUrl: "https://docs.example.com/vue",
    imageUrl: null,
  };

  await repository.saveFields(TAG_ID, changes);

  expect(tag.update).toHaveBeenCalledWith({ id: TAG_ID }, changes);
});

test("hardDelete removes the row", async () => {
  const { repository, tag } = createRepositories();

  await repository.hardDelete(TAG_ID);

  expect(tag.delete).toHaveBeenCalledWith({ id: TAG_ID });
});

test("findPage filters, orders and paginates", async () => {
  const { repository, tag } = createRepositories();
  tag.findAndCount.mockResolvedValue([[{ id: TAG_ID }], 1]);

  await expect(
    repository.findPage(USER_ID, { filterable: true, image: true, docs: true, limit: 5, page: 3 }),
  ).resolves.toEqual({
    items: [{ id: TAG_ID }],
    total: 1,
  });
  const options = tag.findAndCount.mock.calls[0][0];
  expect(options.where).toEqual({
    userId: USER_ID,
    filterable: true,
    imageUrl: expect.objectContaining({ _type: "not" }),
    docsUrl: expect.objectContaining({ _type: "not" }),
  });
  expect(options.order).toEqual({ order: "ASC", name: "ASC" });
  expect(options.skip).toBe(10);
  expect(options.take).toBe(5);
});

test("findPage only restricts for true switches", async () => {
  const { repository, tag } = createRepositories();
  tag.findAndCount.mockResolvedValue([[], 0]);

  await repository.findPage(USER_ID, {
    filterable: null,
    image: null,
    docs: null,
    limit: 20,
    page: 1,
  });

  expect(tag.findAndCount.mock.calls[0][0].where).toEqual({ userId: USER_ID });
});

test("findOneForUser scopes by user and id", async () => {
  const { repository, tag } = createRepositories();
  tag.findOne.mockResolvedValue({ id: TAG_ID });

  await expect(repository.findOneForUser(USER_ID, TAG_ID)).resolves.toEqual({ id: TAG_ID });
  expect(tag.findOne).toHaveBeenCalledWith({
    where: { id: TAG_ID, userId: USER_ID },
    order: { order: "ASC", name: "ASC" },
  });
});

test("findUser loads the user", async () => {
  const { repository, user, getRepository } = createRepositories();
  user.findOne.mockResolvedValue({ id: USER_ID });

  await expect(repository.findUser(USER_ID)).resolves.toEqual({ id: USER_ID });
  expect(getRepository).toHaveBeenCalledWith(User);
  expect(user.findOne).toHaveBeenCalledWith({ where: { id: USER_ID } });
});

test("countUsages sums project and active article links", async () => {
  const { repository, project, articleQuery } = createRepositories();
  project.count.mockResolvedValue(2);
  articleQuery.getCount.mockResolvedValue(3);

  await expect(repository.countUsages(TAG_ID)).resolves.toBe(5);
  expect(project.count).toHaveBeenCalledWith({ where: { tags: { id: TAG_ID } } });
  expect(articleQuery.innerJoin).toHaveBeenCalledWith("article.tags", "tag", "tag.id = :id", {
    id: TAG_ID,
  });
  expect(articleQuery.where).toHaveBeenCalledWith("article.isDeleted = :isDeleted", {
    isDeleted: false,
  });
});

test("findByUser returns the user's tags in display order", async () => {
  const { repository, tag } = createRepositories();
  tag.find.mockResolvedValue([{ id: TAG_ID }]);

  await expect(repository.findByUser(USER_ID)).resolves.toEqual([{ id: TAG_ID }]);
  expect(tag.find).toHaveBeenCalledWith({
    where: { userId: USER_ID },
    order: { order: "ASC", name: "ASC" },
  });
});

test("countByUser counts the user's tags", async () => {
  const { repository, tag } = createRepositories();
  tag.count.mockResolvedValue(4);

  await expect(repository.countByUser(USER_ID)).resolves.toBe(4);
  expect(tag.count).toHaveBeenCalledWith({ where: { userId: USER_ID } });
});

test("renumber writes 1-based positions in one transaction", async () => {
  const { repository, manager, transaction } = createRepositories();
  const otherId = "9b1e3a1e-3b1e-4a1e-9a1e-2f1c9f2e0c3b";

  await repository.renumber(USER_ID, [TAG_ID, otherId]);

  expect(transaction).toHaveBeenCalledTimes(1);
  expect(manager.update).toHaveBeenNthCalledWith(
    1,
    Tag,
    { id: TAG_ID, userId: USER_ID },
    { order: 1 },
  );
  expect(manager.update).toHaveBeenNthCalledWith(
    2,
    Tag,
    { id: otherId, userId: USER_ID },
    { order: 2 },
  );
});
