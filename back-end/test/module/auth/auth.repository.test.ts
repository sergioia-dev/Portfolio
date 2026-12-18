import type { DataSource } from "typeorm";
import AuthRepository, { type NewUser } from "../../../src/module/auth/repository/auth.repository";
import Provider from "../../../src/shared/database/user/provider.entity";
import Role from "../../../src/shared/database/user/role.entity";
import User from "../../../src/shared/database/user/user.entity";
import UserInformation from "../../../src/shared/database/user/user_information.entity";

const createRepository = () => {
  const fakeRepository = {
    findOne: jest.fn(),
    find: jest.fn(),
    create: jest.fn((input: unknown) => input),
    save: jest.fn(async (input: unknown) => input),
    update: jest.fn(async () => ({ affected: 1 })),
  };
  const dataSource = {
    getRepository: jest.fn(() => fakeRepository),
  } as unknown as DataSource;

  return { repository: new AuthRepository(dataSource), fakeRepository, dataSource };
};

test("findByEmail looks a user up by email", async () => {
  const { repository, fakeRepository, dataSource } = createRepository();
  fakeRepository.findOne.mockResolvedValue({ id: "user-id" });

  await expect(repository.findByEmail("john@example.com")).resolves.toEqual({ id: "user-id" });
  expect(dataSource.getRepository).toHaveBeenCalledWith(User);
  expect(fakeRepository.findOne).toHaveBeenCalledWith({ where: { email: "john@example.com" } });
});

test("findByEmailWithProvider loads the user with the provider relation", async () => {
  const { repository, fakeRepository } = createRepository();
  fakeRepository.findOne.mockResolvedValue({ id: "user-id" });

  await expect(repository.findByEmailWithProvider("john@example.com")).resolves.toEqual({
    id: "user-id",
  });
  expect(fakeRepository.findOne).toHaveBeenCalledWith({
    where: { email: "john@example.com" },
    relations: { provider: true },
  });
});

test("linkToProvider updates the provider and clears the password", async () => {
  const { repository, fakeRepository } = createRepository();
  const provider = { id: "p1", name: "GITHUB" } as Provider;

  await repository.linkToProvider("u1", provider, "42");
  expect(fakeRepository.update).toHaveBeenCalledWith(
    { id: "u1" },
    { provider: { id: "p1" }, providerUserId: "42", password: null },
  );
});

test("findByUsername looks a user up by username", async () => {
  const { repository, fakeRepository, dataSource } = createRepository();
  fakeRepository.findOne.mockResolvedValue(null);

  await expect(repository.findByUsername("john")).resolves.toBeNull();
  expect(dataSource.getRepository).toHaveBeenCalledWith(User);
  expect(fakeRepository.findOne).toHaveBeenCalledWith({ where: { username: "john" } });
});

test("findByProviderUserId loads the user by provider and provider id with role functionalities", async () => {
  const { repository, fakeRepository, dataSource } = createRepository();
  fakeRepository.findOne.mockResolvedValue({ id: "user-id" });

  await expect(repository.findByProviderUserId("GITHUB", "42")).resolves.toEqual({
    id: "user-id",
  });
  expect(dataSource.getRepository).toHaveBeenCalledWith(User);
  expect(fakeRepository.findOne).toHaveBeenCalledWith({
    where: { provider: { name: "GITHUB" }, providerUserId: "42" },
    relations: { rol: { functionalities: true } },
  });
});

test("findByEmailWithRole loads the role and its functionalities", async () => {
  const { repository, fakeRepository } = createRepository();
  fakeRepository.findOne.mockResolvedValue({ id: "user-id" });

  await repository.findByEmailWithRole("john@example.com");
  expect(fakeRepository.findOne).toHaveBeenCalledWith({
    where: { email: "john@example.com" },
    relations: { rol: { functionalities: true } },
  });
});

test("findByIdWithRole loads the role and its functionalities", async () => {
  const { repository, fakeRepository } = createRepository();
  fakeRepository.findOne.mockResolvedValue({ id: "user-id" });

  await repository.findByIdWithRole("user-id");
  expect(fakeRepository.findOne).toHaveBeenCalledWith({
    where: { id: "user-id" },
    relations: { rol: { functionalities: true } },
  });
});

test("findRoleByName and findProviderByName delegate to their repositories", async () => {
  const { repository, fakeRepository, dataSource } = createRepository();
  fakeRepository.findOne.mockResolvedValue({ name: "VISITOR" });

  await repository.findRoleByName("VISITOR");
  expect(dataSource.getRepository).toHaveBeenCalledWith(Role);
  expect(fakeRepository.findOne).toHaveBeenCalledWith({ where: { name: "VISITOR" } });

  await repository.findProviderByName("LOCAL");
  expect(dataSource.getRepository).toHaveBeenCalledWith(Provider);
  expect(fakeRepository.findOne).toHaveBeenCalledWith({ where: { name: "LOCAL" } });
});

test("create saves a new user entity", async () => {
  const { repository, fakeRepository } = createRepository();
  const provider = { id: "provider-id", name: "LOCAL" } as Provider;
  const rol = { id: "role-id", name: "VISITOR" } as Role;
  const input: NewUser = {
    id: "user-id",
    username: "john",
    email: "john@example.com",
    password: "hash",
    provider,
    rol,
  };

  await expect(repository.create(input)).resolves.toBe(input);
  expect(fakeRepository.create).toHaveBeenCalledWith(input);
  expect(fakeRepository.save).toHaveBeenCalledWith(input);
});

test("create saves GitHub user information alongside the account", async () => {
  const { repository, fakeRepository, dataSource } = createRepository();
  const provider = { id: "provider-id", name: "GITHUB" } as Provider;
  const rol = { id: "role-id", name: "VISITOR" } as Role;
  const input: NewUser = {
    id: "github-user-id",
    username: "octocat",
    email: null,
    password: null,
    provider,
    rol,
    providerUserId: "42",
    information: {
      imageUrl: "https://avatars.test/octocat.png",
      fullName: "Mona Octocat",
      githubUrl: "https://github.com/octocat",
    },
  };

  await expect(repository.create(input)).resolves.toEqual({
    id: "github-user-id",
    username: "octocat",
    email: null,
    password: null,
    provider,
    rol,
    providerUserId: "42",
  });
  expect(dataSource.getRepository).toHaveBeenCalledWith(User);
  expect(dataSource.getRepository).toHaveBeenCalledWith(UserInformation);
  expect(fakeRepository.save).toHaveBeenNthCalledWith(1, {
    id: "github-user-id",
    username: "octocat",
    email: null,
    password: null,
    provider,
    rol,
    providerUserId: "42",
  });
  expect(fakeRepository.save).toHaveBeenNthCalledWith(2, {
    id: "github-user-id",
    imageUrl: "https://avatars.test/octocat.png",
    fullName: "Mona Octocat",
    githubUrl: "https://github.com/octocat",
  });
});
