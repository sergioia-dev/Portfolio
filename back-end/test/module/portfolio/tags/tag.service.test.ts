import type TagRepository from "../../../../src/module/portfolio/tags/repository/tag.repository";
import TagService from "../../../../src/module/portfolio/tags/service/tag.service";

const TAG_ID = "2f1c9f2e-0c3b-4a1e-9a1e-3b1e3a1e3a1e";
const OTHER_ID = "9b1e3a1e-3b1e-4a1e-9a1e-2f1c9f2e0c3b";
const USER_ID = "6c1e9a1e-3b1e-4a1e-9a1e-2f1c9f2e0c3b";
const UPDATED_AT = new Date("2024-02-01T00:00:00Z");

const tag = (overrides: Record<string, unknown> = {}) => ({
  id: TAG_ID,
  userId: USER_ID,
  name: "React",
  filterable: true,
  imageUrl: null,
  docsUrl: null,
  order: 1,
  createdAt: new Date("2024-01-01T00:00:00Z"),
  updatedAt: UPDATED_AT,
  ...overrides,
});

const createRepository = () => ({
  findById: jest.fn().mockResolvedValue(tag()),
  findByUserAndName: jest.fn().mockResolvedValue(null),
  create: jest.fn(async (input: unknown) => ({ ...(input as object) })),
  saveFields: jest.fn().mockResolvedValue(undefined),
  hardDelete: jest.fn().mockResolvedValue(undefined),
  countUsages: jest.fn().mockResolvedValue(0),
  findPage: jest.fn().mockResolvedValue({ items: [tag()], total: 1 }),
  findByUser: jest.fn().mockResolvedValue([tag()]),
  countByUser: jest.fn().mockResolvedValue(1),
  renumber: jest.fn().mockResolvedValue(undefined),
  findOneForUser: jest.fn().mockResolvedValue(tag()),
  findUser: jest.fn().mockResolvedValue({ id: USER_ID, deletedAt: null }),
});

const createStorage = () => ({
  createObject: jest.fn().mockResolvedValue("https://storage.googleapis.com/bucket/tags/new"),
  deleteObject: jest.fn().mockResolvedValue(undefined),
});

const buildService = () => {
  const repository = createRepository();
  const storage = createStorage();
  return {
    service: new TagService(repository as unknown as TagRepository, storage),
    repository,
    storage,
  };
};

const svg = Buffer.from("<svg></svg>");

test("create stores a trimmed tag without an image", async () => {
  const { service, repository, storage } = buildService();

  await expect(service.create(USER_ID, { name: "  React  " })).resolves.toMatchObject({
    name: "React",
    filterable: true,
    imageUrl: null,
  });
  expect(repository.create).toHaveBeenCalledWith({
    id: expect.any(String),
    name: "React",
    filterable: true,
    docsUrl: null,
    imageUrl: null,
    userId: USER_ID,
    order: 0,
  });
  expect(storage.createObject).not.toHaveBeenCalled();
});

test("create uploads an SVG and stores its public url", async () => {
  const { service, repository, storage } = buildService();

  await service.create(USER_ID, { name: "React", filterable: "false" }, { buffer: svg });

  expect(storage.createObject).toHaveBeenCalledWith(
    expect.stringMatching(new RegExp(`^tags/${USER_ID}/`)),
    svg,
    "image/svg+xml",
    "attachment",
  );
  expect(repository.create).toHaveBeenCalledWith(
    expect.objectContaining({
      filterable: false,
      imageUrl: "https://storage.googleapis.com/bucket/tags/new",
    }),
  );
});

test("create rejects a duplicate name", async () => {
  const { service, repository, storage } = buildService();
  repository.findByUserAndName.mockResolvedValue(tag());

  await expect(service.create(USER_ID, { name: "react" })).rejects.toMatchObject({
    code: "MSG-13",
  });
  expect(repository.create).not.toHaveBeenCalled();
  expect(storage.createObject).not.toHaveBeenCalled();
});

test("create maps a unique violation and removes the uploaded image", async () => {
  const { service, repository, storage } = buildService();
  repository.create.mockRejectedValue({ driverError: { code: "23505" } });

  await expect(service.create(USER_ID, { name: "React" }, { buffer: svg })).rejects.toMatchObject({
    code: "MSG-13",
  });
  expect(storage.deleteObject).toHaveBeenCalledWith("tags/new");
});

test("create rethrows unrelated repository errors", async () => {
  const { service, repository } = buildService();
  repository.create.mockRejectedValue(new Error("boom"));

  await expect(service.create(USER_ID, { name: "React" })).rejects.toThrow("boom");
});

test("create validates fields before writing", async () => {
  const { service, repository } = buildService();

  await expect(service.create(USER_ID, { name: "" })).rejects.toMatchObject({
    code: "INVALID_NAME",
  });
  await expect(
    service.create(USER_ID, { name: "React" }, { buffer: Buffer.from("<html></html>") }),
  ).rejects.toMatchObject({ code: "INVALID_FORMAT" });
  expect(repository.create).not.toHaveBeenCalled();
});

test("update renames a tag and returns the merged entity", async () => {
  const { service, repository } = buildService();

  await expect(
    service.update(USER_ID, TAG_ID, null, { name: "Vue", filterable: "false" }),
  ).resolves.toMatchObject({ id: TAG_ID, name: "Vue", filterable: false, imageUrl: null });
  expect(repository.saveFields).toHaveBeenCalledWith(TAG_ID, {
    name: "Vue",
    filterable: false,
    docsUrl: null,
    imageUrl: null,
  });
  expect(repository.renumber).not.toHaveBeenCalled();
});

test("update enforces the If-Match precondition", async () => {
  const { service, repository } = buildService();

  await expect(
    service.update(USER_ID, TAG_ID, "2024-01-01T00:00:00.000Z", {
      name: "Vue",
      filterable: "true",
    }),
  ).rejects.toMatchObject({ code: "MSG-11" });
  expect(repository.saveFields).not.toHaveBeenCalled();
});

test("update accepts a matching If-Match", async () => {
  const { service, repository } = buildService();

  await service.update(USER_ID, TAG_ID, UPDATED_AT.toISOString(), {
    name: "Vue",
    filterable: "true",
  });

  expect(repository.saveFields).toHaveBeenCalled();
});

test("update rejects unknown, foreign or malformed tags", async () => {
  const { service, repository } = buildService();
  repository.findById.mockResolvedValue(null);
  await expect(
    service.update(USER_ID, TAG_ID, null, { name: "Vue", filterable: "true" }),
  ).rejects.toMatchObject({ code: "MSG-14" });

  repository.findById.mockResolvedValue(tag({ userId: OTHER_ID }));
  await expect(
    service.update(USER_ID, TAG_ID, null, { name: "Vue", filterable: "true" }),
  ).rejects.toMatchObject({ code: "MSG-14" });

  await expect(
    service.update(USER_ID, "nope", null, { name: "Vue", filterable: "true" }),
  ).rejects.toMatchObject({ code: "INVALID_ID" });
});

test("update replaces the image and removes the old object", async () => {
  const { service, repository, storage } = buildService();
  repository.findById.mockResolvedValue(
    tag({ imageUrl: "https://storage.googleapis.com/bucket/tags/old" }),
  );

  await service.update(
    USER_ID,
    TAG_ID,
    null,
    { name: "React", filterable: "true" },
    { buffer: svg },
  );

  expect(storage.deleteObject).toHaveBeenCalledWith("tags/old");
  expect(repository.saveFields).toHaveBeenCalledWith(TAG_ID, {
    name: "React",
    filterable: true,
    docsUrl: null,
    imageUrl: "https://storage.googleapis.com/bucket/tags/new",
  });
});

test("update removes the image when remove_image is true", async () => {
  const { service, repository, storage } = buildService();
  repository.findById.mockResolvedValue(
    tag({ imageUrl: "https://storage.googleapis.com/bucket/tags/old" }),
  );

  await service.update(USER_ID, TAG_ID, null, {
    name: "React",
    filterable: "true",
    remove_image: "true",
  });

  expect(storage.deleteObject).toHaveBeenCalledWith("tags/old");
  expect(repository.saveFields).toHaveBeenCalledWith(TAG_ID, {
    name: "React",
    filterable: true,
    docsUrl: null,
    imageUrl: null,
  });
});

test("update rejects image and remove_image together", async () => {
  const { service } = buildService();

  await expect(
    service.update(
      USER_ID,
      TAG_ID,
      null,
      {
        name: "React",
        filterable: "true",
        remove_image: "true",
      },
      { buffer: svg },
    ),
  ).rejects.toMatchObject({ code: "INVALID_FIELD" });
});

test("update requires filterable and rejects a duplicate name", async () => {
  const { service, repository } = buildService();

  await expect(service.update(USER_ID, TAG_ID, null, { name: "React" })).rejects.toMatchObject({
    code: "MISSING_FIELD",
  });

  repository.findByUserAndName.mockResolvedValue(tag({ id: OTHER_ID }));
  await expect(
    service.update(USER_ID, TAG_ID, null, { name: "Vue", filterable: "true" }),
  ).rejects.toMatchObject({ code: "MSG-13" });
});

test("remove hard deletes the tag and its image", async () => {
  const { service, repository, storage } = buildService();
  repository.findById.mockResolvedValue(
    tag({ imageUrl: "https://storage.googleapis.com/bucket/tags/old" }),
  );

  await service.remove(USER_ID, TAG_ID);

  expect(repository.hardDelete).toHaveBeenCalledWith(TAG_ID);
  expect(storage.deleteObject).toHaveBeenCalledWith("tags/old");
});

test("remove does not delete the image when the tag has none", async () => {
  const { service, storage } = buildService();

  await service.remove(USER_ID, TAG_ID);

  expect(storage.deleteObject).not.toHaveBeenCalled();
});

test("remove rejects a tag used by projects or articles", async () => {
  const { service, repository, storage } = buildService();
  repository.countUsages.mockResolvedValue(1);

  await expect(service.remove(USER_ID, TAG_ID)).rejects.toMatchObject({ code: "MSG-15" });
  expect(repository.hardDelete).not.toHaveBeenCalled();
  expect(storage.deleteObject).not.toHaveBeenCalled();
});

test("list returns the page and metadata", async () => {
  const { service, repository } = buildService();

  await expect(
    service.list(USER_ID, { filterable: "true", limit: "5", page: "2" }),
  ).resolves.toEqual({
    items: [tag()],
    total: 1,
    filterable: true,
    limit: 5,
    image: null,
    docs: null,
    page: 2,
  });
  expect(repository.findPage).toHaveBeenCalledWith(USER_ID, {
    filterable: true,
    image: null,
    docs: null,
    limit: 5,
    page: 2,
  });
});

test("list validates the user before querying tags", async () => {
  const { service, repository } = buildService();

  await expect(service.list("nope", {})).rejects.toMatchObject({ code: "INVALID_ID" });

  repository.findUser.mockResolvedValue(null);
  await expect(service.list(USER_ID, {})).rejects.toMatchObject({ code: "MSG-4" });

  repository.findUser.mockResolvedValue({ id: USER_ID, deletedAt: new Date() });
  await expect(service.list(USER_ID, {})).rejects.toMatchObject({ code: "MSG-4" });

  repository.findUser.mockResolvedValue({ id: USER_ID, deletedAt: null });
  await expect(service.list(USER_ID, { limit: "0" })).rejects.toMatchObject({
    code: "INVALID_QUERY_PARAM",
  });
});

test("get returns a tag of the user", async () => {
  const { service, repository } = buildService();

  await expect(service.get(USER_ID, TAG_ID)).resolves.toMatchObject({ id: TAG_ID });
  expect(repository.findOneForUser).toHaveBeenCalledWith(USER_ID, TAG_ID);
});

test("get rejects a missing user or tag", async () => {
  const { service, repository } = buildService();
  repository.findUser.mockResolvedValue(null);
  await expect(service.get(USER_ID, TAG_ID)).rejects.toMatchObject({ code: "MSG-4" });

  repository.findUser.mockResolvedValue({ id: USER_ID, deletedAt: null });
  repository.findOneForUser.mockResolvedValue(null);
  await expect(service.get(USER_ID, TAG_ID)).rejects.toMatchObject({ code: "MSG-14" });

  await expect(service.get("nope", TAG_ID)).rejects.toMatchObject({ code: "INVALID_ID" });
});

test("create stores docs_url and clears it when blank", async () => {
  const { service, repository } = buildService();

  await service.create(USER_ID, {
    name: "React",
    docs_url: " https://docs.example.com/react ",
  });
  expect(repository.create).toHaveBeenLastCalledWith(
    expect.objectContaining({ docsUrl: "https://docs.example.com/react" }),
  );

  await service.create(USER_ID, { name: "Vue", docs_url: "" });
  expect(repository.create).toHaveBeenLastCalledWith(expect.objectContaining({ docsUrl: null }));
});

test("update clears docs_url when the part is omitted", async () => {
  const { service, repository } = buildService();
  repository.findById.mockResolvedValue(tag({ docsUrl: "https://docs.example.com/react" }));

  await service.update(USER_ID, TAG_ID, null, { name: "React", filterable: "true" });

  expect(repository.saveFields).toHaveBeenCalledWith(
    TAG_ID,
    expect.objectContaining({ docsUrl: null }),
  );
});

test("update rejects a malformed docs_url before writing", async () => {
  const { service, repository } = buildService();

  await expect(
    service.update(USER_ID, TAG_ID, null, {
      name: "React",
      filterable: "true",
      docs_url: "not a url",
    }),
  ).rejects.toMatchObject({ code: "INVALID_FIELD" });
  expect(repository.saveFields).not.toHaveBeenCalled();
});

test("create appends a tag without an order", async () => {
  const { service, repository } = buildService();
  const created = await service.create(USER_ID, { name: "Vue" });
  const createdId = (repository.create.mock.calls[0][0] as { id: string }).id;

  expect(created.order).toBe(2);
  expect(repository.renumber).toHaveBeenCalledWith(USER_ID, [TAG_ID, createdId]);
});

test("create places a tag at the requested order", async () => {
  const { service, repository } = buildService();
  const created = await service.create(USER_ID, { name: "Vue", order: "1" });
  const createdId = (repository.create.mock.calls[0][0] as { id: string }).id;

  expect(created.order).toBe(1);
  expect(repository.renumber).toHaveBeenCalledWith(USER_ID, [createdId, TAG_ID]);
});

test("create rejects an order beyond the end of the list", async () => {
  const { service, repository } = buildService();

  await expect(service.create(USER_ID, { name: "Vue", order: "3" })).rejects.toMatchObject({
    code: "INVALID_FIELD",
  });
  expect(repository.create).not.toHaveBeenCalled();
});

test("update keeps the order when it is omitted", async () => {
  const { service, repository } = buildService();

  const updated = await service.update(USER_ID, TAG_ID, null, {
    name: "Vue",
    filterable: "true",
  });

  expect(updated.order).toBe(1);
  expect(repository.renumber).not.toHaveBeenCalled();
});

test("update moves a tag to the requested order and renumbers the rest", async () => {
  const { service, repository } = buildService();
  const first = "11111111-1111-4111-8111-111111111111";
  const second = "22222222-2222-4222-8222-222222222222";
  repository.findById.mockResolvedValue(tag({ order: 4 }));
  repository.countByUser.mockResolvedValue(4);
  repository.findByUser.mockResolvedValue([
    tag({ id: first, order: 1 }),
    tag({ id: second, order: 2 }),
    tag({ id: OTHER_ID, order: 3 }),
    tag({ id: TAG_ID, order: 4 }),
  ]);

  const updated = await service.update(USER_ID, TAG_ID, null, {
    name: "React",
    filterable: "true",
    order: "2",
  });

  expect(updated.order).toBe(2);
  expect(repository.renumber).toHaveBeenCalledWith(USER_ID, [first, TAG_ID, second, OTHER_ID]);
});

test("update rejects an order beyond the list", async () => {
  const { service, repository } = buildService();

  await expect(
    service.update(USER_ID, TAG_ID, null, {
      name: "React",
      filterable: "true",
      order: "2",
    }),
  ).rejects.toMatchObject({ code: "INVALID_FIELD" });
  expect(repository.saveFields).not.toHaveBeenCalled();
});

test("reorder puts the listed ids first and appends the rest", async () => {
  const { service, repository } = buildService();
  const other = "22222222-2222-4222-8222-222222222222";
  repository.findByUser.mockResolvedValue([
    tag({ id: TAG_ID, order: 1 }),
    tag({ id: other, order: 2 }),
  ]);

  await service.reorder(USER_ID, { ids: [other] });

  expect(repository.renumber).toHaveBeenCalledWith(USER_ID, [other, TAG_ID]);
});

test("reorder rejects a foreign id without writing", async () => {
  const { service, repository } = buildService();
  const foreign = "33333333-3333-4333-8333-333333333333";

  await expect(service.reorder(USER_ID, { ids: [foreign] })).rejects.toMatchObject({
    code: "MSG-14",
  });
  expect(repository.renumber).not.toHaveBeenCalled();
});
