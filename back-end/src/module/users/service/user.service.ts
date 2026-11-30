import { randomUUID } from "node:crypto";
import type { DataSource } from "typeorm";
import type User from "../../../shared/database/user/user.entity";
import {
  createObject,
  deleteObject,
  objectPathFromUrl,
} from "../../../shared/object-storage/object_storage";
import type { PasswordHasher } from "../../auth/service/auth.service";
import {
  emailTaken,
  invalidField,
  invalidUserId,
  unauthorized,
  userNotFound,
  usernameTaken,
} from "../errors/user.errors";

import type UserRepository from "../repository/user.repository";
import type { AccountFields, InformationFields } from "../repository/user.repository";

import { isValidUserId, validateImage, validateUpdateMe } from "../validators/user.validators";

export interface InformationResponse {
  image_url: string | null;
  full_name: string | null;
  phone: string | null;
  country: string | null;
  github_url: string | null;
  gitlab_url: string | null;
  linkedin_url: string | null;
  daily_dev_url: string | null;
  business_email: string | null;
}

export interface UserProfileResponse {
  id: string;
  username: string | null;
  email: string | null;
  provider: string;
  role: string;
  information: InformationResponse | null;
}

type UploadedImage = { buffer: Buffer };

type UserImageStorage = {
  createObject(
    remotePath: string,
    data: Buffer,
    contentType?: string,
    contentDisposition?: string,
  ): Promise<string>;
  deleteObject(remotePath: string): Promise<void>;
};

const defaultStorage: UserImageStorage = { createObject, deleteObject };

const LOCAL_PROVIDER = "LOCAL";

const isUniqueViolation = (error: unknown, column: string): boolean => {
  if (typeof error !== "object" || error === null) return false;
  const { code, detail } = error as { code?: unknown; detail?: unknown };
  return code === "23505" && typeof detail === "string" && detail.includes(column);
};

const toResponse = (user: User): UserProfileResponse => ({
  id: user.id,
  username: user.username,
  email: user.information?.businessEmail == null ? user.email : null,
  provider: user.provider.name,
  role: user.rol.name,
  information: user.information
    ? {
        image_url: user.information.imageUrl ?? null,
        full_name: user.information.fullName,
        phone: user.information.phone,
        country: user.information.country,
        github_url: user.information.githubUrl,
        gitlab_url: user.information.gitlabUrl,
        linkedin_url: user.information.linkedinUrl,
        daily_dev_url: user.information.dailyDevUrl,
        business_email: user.information.businessEmail,
      }
    : null,
});

export default class UserService {
  constructor(
    private readonly repository: UserRepository,
    private readonly dataSource: DataSource,
    private readonly hasher: PasswordHasher,
    private readonly storage: UserImageStorage = defaultStorage,
  ) {}

  async getPublicProfile(id: string): Promise<UserProfileResponse> {
    if (!isValidUserId(id)) throw invalidUserId();
    const user = await this.repository.findByIdWithRelations(id);
    if (!user || user.isDeleted) throw userNotFound();
    return toResponse(user);
  }

  async updateMe(
    userId: string,
    body: unknown,
    file?: UploadedImage,
    removeImage = false,
  ): Promise<UserProfileResponse> {
    const validation = validateUpdateMe(body);
    if ("error" in validation) throw validation.error;
    const input = validation.value;

    const imageValidation = validateImage(file?.buffer);
    if ("error" in imageValidation) throw imageValidation.error;
    const image = imageValidation.value;
    if (removeImage && image != null) throw invalidField("remove_image");

    const existing = await this.repository.findByIdWithRelations(userId);
    if (!existing || existing.isDeleted) throw unauthorized();

    if (input.password !== undefined && existing.provider.name !== LOCAL_PROVIDER) {
      throw invalidField("password");
    }

    if (input.username !== undefined) {
      const owner = await this.repository.findByUsername(input.username);
      if (owner && owner.id !== userId) throw usernameTaken();
    }

    if (input.email !== undefined) {
      const owner = await this.repository.findByEmail(input.email);
      if (owner && owner.id !== userId) throw emailTaken();
    }

    let uploadedUrl: string | null = null;
    if (image != null) {
      uploadedUrl = await this.storage.createObject(
        `users/${userId}/${randomUUID()}.${image.extension}`,
        image.buffer,
        image.contentType,
      );
    }

    const nextImageUrl = uploadedUrl ?? (removeImage ? null : undefined);

    try {
      const password =
        input.password === undefined ? undefined : await this.hasher.hash(input.password);

      await this.dataSource.transaction(async (manager) => {
        const account: AccountFields = {};
        if (input.username !== undefined) account.username = input.username;
        if (input.email !== undefined) account.email = input.email;
        if (password !== undefined) account.password = password;
        await this.repository.updateAccount(userId, account, manager);
        if (input.information !== undefined || nextImageUrl !== undefined) {
          const information: InformationFields = { ...input.information };
          if (nextImageUrl !== undefined) information.imageUrl = nextImageUrl;
          await this.repository.upsertInformation(userId, information, manager);
        }
      });
    } catch (error) {
      if (uploadedUrl != null) await this.removeStoredImage(uploadedUrl);
      if (isUniqueViolation(error, "username")) throw usernameTaken();
      if (isUniqueViolation(error, "email")) throw emailTaken();
      throw error;
    }

    if (nextImageUrl !== undefined) {
      await this.removeStoredImage(existing.information?.imageUrl ?? null);
    }

    const updated = await this.repository.findByIdWithRelations(userId);
    if (!updated) throw unauthorized();
    return toResponse(updated);
  }

  async deleteMe(userId: string): Promise<void> {
    await this.repository.softDelete(userId);
  }

  private async removeStoredImage(imageUrl: string | null): Promise<void> {
    if (imageUrl == null) return;
    try {
      await this.storage.deleteObject(objectPathFromUrl(imageUrl));
    } catch (error) {
      console.error("!!! Error deleting user image :\n", error);
    }
  }
}
