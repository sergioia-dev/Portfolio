import { randomUUID } from "node:crypto";
import bcrypt from "bcrypt";
import type User from "../../../shared/database/user/user.entity";
import type Jwt from "../../../shared/security/jwt/jwt";
import { emailTaken, invalidCredentials, unauthorized, usernameTaken } from "../errors/auth.errors";
import type AuthRepository from "../repository/auth.repository";
import type { OAuthProfile, OAuthProviderName } from "../util/oauth_provider";
import { validateLogin, validateRegister } from "../validators/auth.validators";

export interface PasswordHasher {
  hash(password: string): Promise<string>;
  compare(password: string, hash: string): Promise<boolean>;
}

export class BcryptPasswordHasher implements PasswordHasher {
  constructor(private readonly cost = 12) {}

  hash(password: string): Promise<string> {
    return bcrypt.hash(password, this.cost);
  }

  compare(password: string, hash: string): Promise<boolean> {
    return bcrypt.compare(password, hash);
  }
}

export interface SafeUser {
  id: string;
  username: string | null;
  email: string | null;
  role: string;
}

export interface LoginResult {
  user: SafeUser;
  accessToken: string;
  refreshToken: string;
  permissions: string[];
}

const DEFAULT_ROLE = "VISITOR";
const DEFAULT_PROVIDER = "LOCAL";

const toSafeUser = (user: User): SafeUser => ({
  id: user.id,
  username: user.username,
  email: user.email,
  role: user.rol.name,
});

const isUniqueViolation = (error: unknown, column: string): boolean => {
  if (typeof error !== "object" || error === null) return false;
  const { code, detail } = error as { code?: unknown; detail?: unknown };
  return code === "23505" && typeof detail === "string" && detail.includes(column);
};

export default class AuthService {
  constructor(
    private readonly repository: AuthRepository,
    private readonly jwt: Jwt,
    private readonly hasher: PasswordHasher,
  ) {}

  async register(body: unknown): Promise<SafeUser> {
    const validation = validateRegister(body);
    if ("error" in validation) throw validation.error;
    const { username, email, password } = validation.value;

    if (await this.repository.findByUsername(username)) throw usernameTaken();
    if (await this.repository.findByEmail(email)) throw emailTaken();

    const [role, provider] = await Promise.all([
      this.repository.findRoleByName(DEFAULT_ROLE),
      this.repository.findProviderByName(DEFAULT_PROVIDER),
    ]);
    if (!role || !provider) {
      throw new Error(`Missing seed data: role ${DEFAULT_ROLE} or provider ${DEFAULT_PROVIDER}`);
    }

    try {
      const created = await this.repository.create({
        id: randomUUID(),
        username,
        email,
        password: await this.hasher.hash(password),
        rol: role,
        provider,
      });
      return toSafeUser(created);
    } catch (error) {
      if (isUniqueViolation(error, "username")) throw usernameTaken();
      if (isUniqueViolation(error, "email")) throw emailTaken();
      throw error;
    }
  }

  async login(body: unknown): Promise<LoginResult> {
    const validation = validateLogin(body);
    if ("error" in validation) throw validation.error;
    const { email, password } = validation.value;

    const user = await this.repository.findByEmailWithRole(email);
    if (!user || user.isDeleted) throw invalidCredentials();
    if (!user.password || !(await this.hasher.compare(password, user.password))) {
      throw invalidCredentials();
    }

    return this.issueSession(user);
  }

  async loginWithProvider(
    providerName: OAuthProviderName,
    profile: OAuthProfile,
  ): Promise<LoginResult> {
    const existing = await this.repository.findByProviderUserId(
      providerName,
      profile.providerUserId,
    );
    if (existing) {
      if (existing.isDeleted) throw unauthorized();
      return this.issueSession(existing);
    }

    const [role, provider] = await Promise.all([
      this.repository.findRoleByName(DEFAULT_ROLE),
      this.repository.findProviderByName(providerName),
    ]);
    if (!role || !provider) {
      throw new Error(`Missing seed data: role ${DEFAULT_ROLE} or provider ${providerName}`);
    }

    const emailOwner =
      profile.email === null ? null : await this.repository.findByEmailWithProvider(profile.email);

    if (emailOwner && !emailOwner.isDeleted && emailOwner.provider.name === DEFAULT_PROVIDER) {
      await this.repository.linkToProvider(emailOwner.id, provider, profile.providerUserId);
      const linked = await this.repository.findByIdWithRole(emailOwner.id);
      if (!linked) throw new Error(`Linked ${providerName} user ${emailOwner.id} was not found`);
      return this.issueSession(linked);
    }

    const username = await this.allocateUsername(profile.username);
    const created = await this.repository.create({
      id: randomUUID(),
      username,
      email: emailOwner ? null : profile.email,
      password: null,
      provider,
      rol: role,
      providerUserId: profile.providerUserId,
      information: {
        imageUrl: profile.imageUrl,
        fullName: profile.name,
        githubUrl: profile.profileUrl ?? null,
      },
    });

    const user = await this.repository.findByIdWithRole(created.id);
    if (!user) throw new Error(`Created ${providerName} user ${created.id} was not found`);
    return this.issueSession(user);
  }

  private issueSession(user: User): LoginResult {
    const permissions = user.rol.functionalities.map((functionality) => functionality.name);
    return {
      user: toSafeUser(user),
      accessToken: this.jwt.generateAccessToken(
        user.id,
        user.email ?? "",
        user.rol.name,
        permissions,
      ),
      refreshToken: this.jwt.generateRefreshToken(user.id),
      permissions,
    };
  }

  private async allocateUsername(base: string): Promise<string> {
    let candidate = base;
    let suffix = 0;
    while (await this.repository.findByUsername(candidate)) {
      suffix += 1;
      candidate = `${base}-${suffix}`;
    }
    return candidate;
  }

  async refresh(refreshToken: string | null | undefined): Promise<string> {
    if (!refreshToken) throw unauthorized();

    let subject: string;
    try {
      subject = this.jwt.verifyRefreshToken(refreshToken).sub;
    } catch {
      throw unauthorized();
    }

    const user = await this.repository.findByIdWithRole(subject);
    if (!user || user.isDeleted) throw unauthorized();

    return this.jwt.generateAccessToken(
      user.id,
      user.email ?? "",
      user.rol.name,
      user.rol.functionalities.map((functionality) => functionality.name),
    );
  }
}
