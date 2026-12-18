import type AuthRepository from "../../../src/module/auth/repository/auth.repository";
import AuthService, {
  BcryptPasswordHasher,
  type PasswordHasher,
} from "../../../src/module/auth/service/auth.service";
import type User from "../../../src/shared/database/user/user.entity";
import type Jwt from "../../../src/shared/security/jwt/jwt";

const buildUser = (overrides: Partial<User> = {}): User =>
  ({
    id: "user-id",
    username: "john",
    email: "john@example.com",
    password: "hashed:Password1!",
    deletedAt: null,
    isDeleted: false,
    rol: {
      id: "role-id",
      name: "VISITOR",
      description: "Visitor role",
      functionalities: [{ id: "functionality-id", name: "READ_BLOGS" }],
    },
    ...overrides,
  }) as unknown as User;

const buildService = () => {
  const repository = {
    findByEmail: jest.fn(),
    findByEmailWithProvider: jest.fn(),
    findByUsername: jest.fn(),
    findByProviderUserId: jest.fn(),
    findByEmailWithRole: jest.fn(),
    findByIdWithRole: jest.fn(),
    linkToProvider: jest.fn(),
    findRoleByName: jest.fn<Promise<{ id: string; name: string } | null>, []>(async () => ({
      id: "role-id",
      name: "VISITOR",
    })),
    findProviderByName: jest.fn<Promise<{ id: string; name: string } | null>, []>(async () => ({
      id: "provider-id",
      name: "LOCAL",
    })),
    create: jest.fn(async (input: Partial<User>) => buildUser(input)),
  };
  const jwt = {
    generateAccessToken: jest.fn(() => "access-token"),
    generateRefreshToken: jest.fn(() => "refresh-token"),
    verifyRefreshToken: jest.fn(() => ({ sub: "user-id" })),
  };
  const hasher = {
    hash: jest.fn(async (password: string) => `hashed:${password}`),
    compare: jest.fn(async (password: string, hash: string) => hash === `hashed:${password}`),
  };
  const service = new AuthService(
    repository as unknown as AuthRepository,
    jwt as unknown as Jwt,
    hasher as unknown as PasswordHasher,
  );

  return { service, repository, jwt, hasher };
};

const validRegister = {
  username: "john-doe",
  email: "john@example.com",
  password: "Password1!",
};

test("register hashes the password and returns the safe user", async () => {
  const { service, repository, hasher } = buildService();
  repository.findByUsername.mockResolvedValue(null);
  repository.findByEmail.mockResolvedValue(null);

  await expect(service.register(validRegister)).resolves.toEqual({
    id: expect.any(String),
    username: "john-doe",
    email: "john@example.com",
    role: "VISITOR",
  });
  expect(hasher.hash).toHaveBeenCalledWith("Password1!");
  expect(repository.create).toHaveBeenCalledWith(
    expect.objectContaining({
      username: "john-doe",
      email: "john@example.com",
      password: "hashed:Password1!",
      rol: { id: "role-id", name: "VISITOR" },
      provider: { id: "provider-id", name: "LOCAL" },
    }),
  );
});

test("register rejects a taken username with MSG-1", async () => {
  const { service, repository } = buildService();
  repository.findByUsername.mockResolvedValue(buildUser());

  await expect(service.register(validRegister)).rejects.toMatchObject({
    code: "MSG-1",
    httpStatus: 409,
  });
  expect(repository.create).not.toHaveBeenCalled();
});

test("register rejects a taken email with MSG-2", async () => {
  const { service, repository } = buildService();
  repository.findByUsername.mockResolvedValue(null);
  repository.findByEmail.mockResolvedValue(buildUser());

  await expect(service.register(validRegister)).rejects.toMatchObject({
    code: "MSG-2",
    httpStatus: 409,
  });
  expect(repository.create).not.toHaveBeenCalled();
});

test("register rejects an invalid password with MSG-3", async () => {
  const { service } = buildService();

  await expect(service.register({ ...validRegister, password: "weak" })).rejects.toMatchObject({
    code: "MSG-3",
    httpStatus: 400,
  });
});

test("register rejects a malformed email with INVALID_EMAIL", async () => {
  const { service } = buildService();

  await expect(service.register({ ...validRegister, email: "nope" })).rejects.toMatchObject({
    code: "INVALID_EMAIL",
    httpStatus: 400,
  });
});

test("register fails when the seed data is missing", async () => {
  const { service, repository } = buildService();
  repository.findByUsername.mockResolvedValue(null);
  repository.findByEmail.mockResolvedValue(null);
  repository.findRoleByName.mockResolvedValue(null);

  await expect(service.register(validRegister)).rejects.toThrow("Missing seed data");
  expect(repository.create).not.toHaveBeenCalled();
});

test("register maps a username unique violation from the database to MSG-1", async () => {
  const { service, repository } = buildService();
  repository.findByUsername.mockResolvedValue(null);
  repository.findByEmail.mockResolvedValue(null);
  repository.create.mockRejectedValue({
    code: "23505",
    detail: "Key (username)=(john-doe) already exists.",
  });

  await expect(service.register(validRegister)).rejects.toMatchObject({ code: "MSG-1" });
});

test("register maps an email unique violation from the database to MSG-2", async () => {
  const { service, repository } = buildService();
  repository.findByUsername.mockResolvedValue(null);
  repository.findByEmail.mockResolvedValue(null);
  repository.create.mockRejectedValue({
    code: "23505",
    detail: "Key (email)=(john@example.com) already exists.",
  });

  await expect(service.register(validRegister)).rejects.toMatchObject({ code: "MSG-2" });
});

test("register rethrows unrelated database errors", async () => {
  const { service, repository } = buildService();
  repository.findByUsername.mockResolvedValue(null);
  repository.findByEmail.mockResolvedValue(null);
  repository.create.mockRejectedValue(new Error("connection lost"));

  await expect(service.register(validRegister)).rejects.toThrow("connection lost");
});

test("login issues tokens for valid credentials", async () => {
  const { service, repository, jwt } = buildService();
  repository.findByEmailWithRole.mockResolvedValue(buildUser());

  await expect(
    service.login({ email: "john@example.com", password: "Password1!" }),
  ).resolves.toEqual({
    user: { id: "user-id", username: "john", email: "john@example.com", role: "VISITOR" },
    accessToken: "access-token",
    refreshToken: "refresh-token",
    permissions: ["READ_BLOGS"],
  });
  expect(jwt.generateAccessToken).toHaveBeenCalledWith("user-id", "john@example.com", "VISITOR", [
    "READ_BLOGS",
  ]);
  expect(jwt.generateRefreshToken).toHaveBeenCalledWith("user-id");
});

test("login rejects unknown, deleted and wrongly authenticated users with MSG-4", async () => {
  const { service, repository } = buildService();

  repository.findByEmailWithRole.mockResolvedValue(null);
  await expect(
    service.login({ email: "john@example.com", password: "Password1!" }),
  ).rejects.toMatchObject({ code: "MSG-4", httpStatus: 401 });

  repository.findByEmailWithRole.mockResolvedValue(buildUser({ isDeleted: true }));
  await expect(
    service.login({ email: "john@example.com", password: "Password1!" }),
  ).rejects.toMatchObject({ code: "MSG-4" });

  repository.findByEmailWithRole.mockResolvedValue(buildUser());
  await expect(
    service.login({ email: "john@example.com", password: "Wrong1!aa" }),
  ).rejects.toMatchObject({ code: "MSG-4" });
});

test("refresh issues a new access token", async () => {
  const { service, repository, jwt } = buildService();
  repository.findByIdWithRole.mockResolvedValue(buildUser());

  await expect(service.refresh("refresh-token")).resolves.toBe("access-token");
  expect(jwt.verifyRefreshToken).toHaveBeenCalledWith("refresh-token");
  expect(jwt.generateAccessToken).toHaveBeenCalledWith("user-id", "john@example.com", "VISITOR", [
    "READ_BLOGS",
  ]);
});

test("refresh rejects a missing, invalid, or deleted-user token with 401", async () => {
  const { service, repository, jwt } = buildService();

  await expect(service.refresh(null)).rejects.toMatchObject({
    code: "UNAUTHORIZED",
    httpStatus: 401,
  });
  await expect(service.refresh(undefined)).rejects.toMatchObject({ code: "UNAUTHORIZED" });

  jwt.verifyRefreshToken.mockImplementation(() => {
    throw new Error("invalid signature");
  });
  await expect(service.refresh("broken")).rejects.toMatchObject({ code: "UNAUTHORIZED" });

  jwt.verifyRefreshToken.mockReturnValue({ sub: "user-id" });
  repository.findByIdWithRole.mockResolvedValue(null);
  await expect(service.refresh("refresh-token")).rejects.toMatchObject({ code: "UNAUTHORIZED" });

  repository.findByIdWithRole.mockResolvedValue(buildUser({ isDeleted: true }));
  await expect(service.refresh("refresh-token")).rejects.toMatchObject({ code: "UNAUTHORIZED" });
});

test("bcrypt hasher hashes and compares passwords", async () => {
  const hasher = new BcryptPasswordHasher(4);
  const hash = await hasher.hash("Password1!");

  expect(hash).not.toBe("Password1!");
  await expect(hasher.compare("Password1!", hash)).resolves.toBe(true);
  await expect(hasher.compare("Other1!aa", hash)).resolves.toBe(false);
  expect(new BcryptPasswordHasher()).toBeInstanceOf(BcryptPasswordHasher);
});

const githubProfile = {
  providerUserId: "42",
  username: "octocat",
  email: "octocat@example.com",
  name: "Mona Octocat",
  imageUrl: "https://avatars.test/octocat.png",
  profileUrl: "https://github.com/octocat",
};

const googleProfile = {
  providerUserId: "42",
  username: "octocat",
  email: "octocat@gmail.com",
  name: "Mona Octocat",
  imageUrl: "https://avatars.test/octocat.png",
};

const buildProviderRepository = (providerName: "GITHUB" | "GOOGLE") => {
  const built = buildService();
  built.repository.findProviderByName.mockResolvedValue({ id: "provider-id", name: providerName });
  built.repository.findByProviderUserId.mockResolvedValue(null);
  built.repository.findByUsername.mockResolvedValue(null);
  built.repository.findByEmail.mockResolvedValue(null);
  return built;
};

test("loginWithProvider logs an existing GitHub account into the same account", async () => {
  const { service, repository, jwt } = buildService();
  const existing = buildUser({
    id: "github-user-id",
    username: "octocat",
    email: null,
    password: null,
    providerUserId: "42",
  });
  repository.findByProviderUserId.mockResolvedValue(existing);

  await expect(service.loginWithProvider("GITHUB", githubProfile)).resolves.toMatchObject({
    user: { id: "github-user-id", username: "octocat", email: null, role: "VISITOR" },
    accessToken: "access-token",
    refreshToken: "refresh-token",
    permissions: ["READ_BLOGS"],
  });
  expect(repository.findByProviderUserId).toHaveBeenCalledWith("GITHUB", "42");
  expect(jwt.generateAccessToken).toHaveBeenCalledWith("github-user-id", "", "VISITOR", [
    "READ_BLOGS",
  ]);
  expect(repository.create).not.toHaveBeenCalled();
});

test("loginWithProvider rejects a deleted account", async () => {
  const { service, repository } = buildService();
  repository.findByProviderUserId.mockResolvedValue(buildUser({ isDeleted: true }));

  await expect(service.loginWithProvider("GITHUB", githubProfile)).rejects.toMatchObject({
    code: "UNAUTHORIZED",
    httpStatus: 401,
  });
});

test("loginWithProvider creates a new VISITOR account with GitHub profile data", async () => {
  const { service, repository } = buildProviderRepository("GITHUB");
  const created = buildUser({
    id: "new-user-id",
    username: "octocat",
    email: "octocat@example.com",
    password: null,
    providerUserId: "42",
  });
  repository.findByIdWithRole.mockResolvedValue(created);

  await expect(service.loginWithProvider("GITHUB", githubProfile)).resolves.toMatchObject({
    user: { id: "new-user-id", username: "octocat", email: "octocat@example.com", role: "VISITOR" },
  });
  expect(repository.findRoleByName).toHaveBeenCalledWith("VISITOR");
  expect(repository.findProviderByName).toHaveBeenCalledWith("GITHUB");
  expect(repository.create).toHaveBeenCalledWith({
    id: expect.any(String),
    username: "octocat",
    email: "octocat@example.com",
    password: null,
    provider: { id: "provider-id", name: "GITHUB" },
    rol: { id: "role-id", name: "VISITOR" },
    providerUserId: "42",
    information: {
      imageUrl: "https://avatars.test/octocat.png",
      fullName: "Mona Octocat",
      githubUrl: "https://github.com/octocat",
    },
  });
  expect(repository.findByIdWithRole).toHaveBeenCalledWith(expect.any(String));
});

test("loginWithProvider creates a new VISITOR account with Google profile data", async () => {
  const { service, repository } = buildProviderRepository("GOOGLE");
  repository.findByIdWithRole.mockResolvedValue(
    buildUser({
      id: "new-user-id",
      username: "octocat",
      email: "octocat@gmail.com",
      password: null,
    }),
  );

  await service.loginWithProvider("GOOGLE", googleProfile);

  expect(repository.findProviderByName).toHaveBeenCalledWith("GOOGLE");
  expect(repository.create).toHaveBeenCalledWith({
    id: expect.any(String),
    username: "octocat",
    email: "octocat@gmail.com",
    password: null,
    provider: { id: "provider-id", name: "GOOGLE" },
    rol: { id: "role-id", name: "VISITOR" },
    providerUserId: "42",
    information: {
      imageUrl: "https://avatars.test/octocat.png",
      fullName: "Mona Octocat",
      githubUrl: null,
    },
  });
});

test("loginWithProvider keeps equal provider ids from GitHub and Google distinct", async () => {
  const { service, repository } = buildService();
  repository.findProviderByName
    .mockResolvedValueOnce({ id: "provider-GITHUB", name: "GITHUB" })
    .mockResolvedValueOnce({ id: "provider-GOOGLE", name: "GOOGLE" });
  repository.findByProviderUserId.mockResolvedValue(null);
  repository.findByUsername.mockResolvedValue(null);
  repository.findByEmail.mockResolvedValue(null);
  repository.create.mockImplementation(async (input: Partial<User>) => buildUser(input));
  repository.findByIdWithRole.mockImplementation(async (id: string) =>
    buildUser({ id, username: "octocat", password: null }),
  );

  await service.loginWithProvider("GITHUB", githubProfile);
  await service.loginWithProvider("GOOGLE", googleProfile);

  expect(repository.findByProviderUserId).toHaveBeenNthCalledWith(1, "GITHUB", "42");
  expect(repository.findByProviderUserId).toHaveBeenNthCalledWith(2, "GOOGLE", "42");
  expect(repository.create).toHaveBeenCalledTimes(2);
  expect(repository.create).toHaveBeenNthCalledWith(
    1,
    expect.objectContaining({ provider: { id: "provider-GITHUB", name: "GITHUB" } }),
  );
  expect(repository.create).toHaveBeenNthCalledWith(
    2,
    expect.objectContaining({ provider: { id: "provider-GOOGLE", name: "GOOGLE" } }),
  );
});

test("loginWithProvider suffixes a colliding username until it is free", async () => {
  const { service, repository } = buildProviderRepository("GITHUB");
  repository.findByUsername.mockImplementation(async (username: string) =>
    username === "octocat" || username === "octocat-1" ? buildUser() : null,
  );
  repository.findByIdWithRole.mockResolvedValue(buildUser({ username: "octocat-2" }));

  await service.loginWithProvider("GITHUB", githubProfile);

  expect(repository.findByUsername).toHaveBeenNthCalledWith(1, "octocat");
  expect(repository.findByUsername).toHaveBeenNthCalledWith(2, "octocat-1");
  expect(repository.findByUsername).toHaveBeenNthCalledWith(3, "octocat-2");
  expect(repository.create).toHaveBeenCalledWith(
    expect.objectContaining({ username: "octocat-2" }),
  );
});

test("loginWithProvider links to an existing LOCAL account when the OAuth email is already taken", async () => {
  const { service, repository } = buildProviderRepository("GITHUB");
  const localAccount = buildUser({
    id: "local-id",
    email: "octocat@example.com",
    provider: { id: "provider-local", name: "LOCAL" },
  });
  repository.findByEmailWithProvider.mockResolvedValue(localAccount);
  repository.findByIdWithRole.mockResolvedValue(localAccount);

  await expect(service.loginWithProvider("GITHUB", githubProfile)).resolves.toMatchObject({
    user: { id: "local-id" },
  });

  expect(repository.linkToProvider).toHaveBeenCalledWith(
    "local-id",
    { id: "provider-id", name: "GITHUB" },
    "42",
  );
  expect(repository.create).not.toHaveBeenCalled();
});

test("loginWithProvider keeps a non-LOCAL email owner separate with a null email", async () => {
  const { service, repository } = buildProviderRepository("GITHUB");
  const githubAccount = buildUser({
    id: "github-owner-id",
    email: "octocat@example.com",
    provider: { id: "provider-id", name: "GITHUB" },
  });
  repository.findByEmailWithProvider.mockResolvedValue(githubAccount);
  repository.findByIdWithRole.mockResolvedValue(
    buildUser({ id: "github-user-id", username: "octocat", email: null, password: null }),
  );

  await service.loginWithProvider("GITHUB", githubProfile);

  expect(repository.linkToProvider).not.toHaveBeenCalled();
  expect(repository.create).toHaveBeenCalledWith(
    expect.objectContaining({ email: null, username: "octocat" }),
  );
});

test("loginWithProvider still creates a null-email account when the email owner is soft-deleted", async () => {
  const { service, repository } = buildProviderRepository("GITHUB");
  const deletedAccount = buildUser({
    id: "deleted-id",
    email: "octocat@example.com",
    isDeleted: true,
    provider: { id: "provider-local", name: "LOCAL" },
  });
  repository.findByEmailWithProvider.mockResolvedValue(deletedAccount);
  repository.findByIdWithRole.mockResolvedValue(
    buildUser({ id: "github-user-id", username: "octocat", email: null, password: null }),
  );

  await service.loginWithProvider("GITHUB", githubProfile);

  expect(repository.linkToProvider).not.toHaveBeenCalled();
  expect(repository.create).toHaveBeenCalledWith(expect.objectContaining({ email: null }));
});

test("loginWithProvider allows a hidden email", async () => {
  const { service, repository } = buildProviderRepository("GITHUB");
  repository.findByIdWithRole.mockResolvedValue(
    buildUser({ id: "github-user-id", username: "octocat", email: null, password: null }),
  );

  const session = await service.loginWithProvider("GITHUB", { ...githubProfile, email: null });

  expect(repository.findByEmail).not.toHaveBeenCalled();
  expect(repository.create).toHaveBeenCalledWith(expect.objectContaining({ email: null }));
  expect(session.user.email).toBeNull();
});

test("loginWithProvider fails when seed data is missing", async () => {
  const { service, repository } = buildProviderRepository("GITHUB");
  repository.findProviderByName.mockResolvedValue(null);

  await expect(service.loginWithProvider("GITHUB", githubProfile)).rejects.toThrow(
    "Missing seed data",
  );
  expect(repository.create).not.toHaveBeenCalled();
});

test("loginWithProvider fails when the created account cannot be reloaded", async () => {
  const { service, repository } = buildProviderRepository("GITHUB");
  repository.findByIdWithRole.mockResolvedValue(null);

  await expect(service.loginWithProvider("GITHUB", githubProfile)).rejects.toThrow("was not found");
});
