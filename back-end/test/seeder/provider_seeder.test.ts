import type { DataSource } from "typeorm";
import seedProviders from "../../database/seeder/provider_seeder";
import Provider from "../../src/shared/database/user/provider.entity";

const createDataSource = (existingNames: string[]) => {
  const repository = {
    find: jest.fn(async () => existingNames.map((name) => ({ name }))),
    create: jest.fn((input: unknown) => input),
    save: jest.fn(async (input: unknown) => input),
  };
  const dataSource = {
    getRepository: jest.fn(() => repository),
  } as unknown as DataSource;
  return { dataSource, repository };
};

test("seedProviders creates the missing GITHUB and GOOGLE providers", async () => {
  const { dataSource, repository } = createDataSource(["LOCAL"]);

  await seedProviders(dataSource);

  expect(dataSource.getRepository).toHaveBeenCalledWith(Provider);
  expect(repository.find).toHaveBeenCalledWith({ select: { name: true } });
  expect(repository.save).toHaveBeenCalledWith([
    { id: expect.any(String), name: "GITHUB" },
    { id: expect.any(String), name: "GOOGLE" },
  ]);
});

test("seedProviders is idempotent when every provider exists", async () => {
  const { dataSource, repository } = createDataSource(["LOCAL", "GITHUB", "GOOGLE"]);

  await seedProviders(dataSource);

  expect(repository.create).not.toHaveBeenCalled();
  expect(repository.save).not.toHaveBeenCalled();
});
