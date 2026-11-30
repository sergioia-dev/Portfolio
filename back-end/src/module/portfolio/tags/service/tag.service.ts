import { randomUUID } from "node:crypto";
import type Tag from "../../../../shared/database/tag/tag.entity";
import {
  createObject,
  deleteObject,
  objectPathFromUrl,
} from "../../../../shared/object-storage/object_storage";
import {
  invalidField,
  preconditionFailed,
  type TagError,
  tagInUse,
  tagNameTaken,
  tagNotFound,
  userNotFound,
} from "../errors/tag.errors";
import type TagRepository from "../repository/tag.repository";
import {
  validateDocsUrl,
  validateFilterable,
  validateImage,
  validateListQuery,
  validateOrder,
  validateOrderIds,
  validateRemoveImage,
  validateTagId,
  validateTagName,
} from "../validators/tag.validators";

type Validation<T> = { value: T } | { error: TagError };
type UploadedImage = { buffer: Buffer };
type TagImageStorage = {
  createObject(
    remotePath: string,
    data: Buffer,
    contentType?: string,
    contentDisposition?: string,
  ): Promise<string>;
  deleteObject(remotePath: string): Promise<void>;
};
type ListResult = {
  items: Tag[];
  total: number;
  filterable: boolean | null;
  image: boolean | null;
  docs: boolean | null;
  limit: number;
  page: number;
};

const defaultStorage: TagImageStorage = { createObject, deleteObject };

function unwrap<T>(result: Validation<T>): T {
  if ("error" in result) {
    throw result.error;
  }
  return result.value;
}

function isUniqueViolation(error: unknown): boolean {
  const candidate = error as { code?: string; driverError?: { code?: string } };
  return candidate.code === "23505" || candidate.driverError?.code === "23505";
}

export default class TagService {
  constructor(
    private readonly repository: TagRepository,
    private readonly storage: TagImageStorage = defaultStorage,
  ) {}

  private async findOwnedTag(userId: string, id: string): Promise<Tag> {
    unwrap(validateTagId(id));
    const tag = await this.repository.findById(id);
    if (tag == null || tag.userId !== userId) {
      throw tagNotFound();
    }
    return tag;
  }

  private async uploadImage(userId: string, image: Buffer): Promise<string> {
    return this.storage.createObject(
      `tags/${userId}/${randomUUID()}`,
      image,
      "image/svg+xml",
      "attachment",
    );
  }

  private async removeStoredImage(imageUrl: string | null): Promise<void> {
    if (imageUrl != null) {
      await this.storage.deleteObject(objectPathFromUrl(imageUrl));
    }
  }

  private async placeTag(
    userId: string,
    tagId: string,
    requestedOrder: number | null,
  ): Promise<number> {
    const tags = await this.repository.findByUser(userId);
    const others = tags.filter((tag) => tag.id !== tagId).map((tag) => tag.id);
    const index = requestedOrder == null ? others.length : requestedOrder - 1;
    if (index < 0 || index > others.length) {
      throw invalidField("order");
    }
    others.splice(index, 0, tagId);
    await this.repository.renumber(userId, others);
    return index + 1;
  }

  async create(userId: string, body: unknown, file?: UploadedImage): Promise<Tag> {
    const name = unwrap(validateTagName(body));
    const filterable = unwrap(validateFilterable(body));
    const docsUrl = unwrap(validateDocsUrl(body));
    const order = unwrap(validateOrder(body));
    const image = unwrap(validateImage(file?.buffer));
    if (order != null && order > (await this.repository.countByUser(userId)) + 1) {
      throw invalidField("order");
    }
    if ((await this.repository.findByUserAndName(userId, name)) != null) {
      throw tagNameTaken();
    }
    const id = randomUUID();
    let imageUrl: string | null = null;
    if (image != null) {
      imageUrl = await this.uploadImage(userId, image);
    }
    let created: Tag;
    try {
      created = await this.repository.create({
        id,
        name,
        filterable,
        docsUrl,
        imageUrl,
        userId,
        order: 0,
      });
    } catch (error) {
      if (isUniqueViolation(error)) {
        await this.removeStoredImage(imageUrl);
        throw tagNameTaken();
      }
      throw error;
    }
    const position = await this.placeTag(userId, id, order);
    return Object.assign(created, { order: position });
  }

  async update(
    userId: string,
    id: string,
    ifMatch: string | null,
    body: unknown,
    file?: UploadedImage,
  ): Promise<Tag> {
    const existing = await this.findOwnedTag(userId, id);
    if (ifMatch != null && ifMatch !== existing.updatedAt.toISOString()) {
      throw preconditionFailed();
    }
    const name = unwrap(validateTagName(body));
    const filterable = unwrap(validateFilterable(body, true));
    const docsUrl = unwrap(validateDocsUrl(body));
    const order = unwrap(validateOrder(body));
    const removeImage = unwrap(validateRemoveImage(body));
    if (removeImage && file != null) {
      throw invalidField("remove_image");
    }
    if (order != null && order > (await this.repository.countByUser(userId))) {
      throw invalidField("order");
    }
    const image = unwrap(validateImage(file?.buffer));
    if ((await this.repository.findByUserAndName(userId, name, id)) != null) {
      throw tagNameTaken();
    }
    let imageUrl = existing.imageUrl;
    if (image != null) {
      imageUrl = await this.uploadImage(userId, image);
    }
    if (image != null || removeImage) {
      await this.removeStoredImage(existing.imageUrl);
    }
    if (removeImage) {
      imageUrl = null;
    }
    await this.repository.saveFields(id, { name, filterable, docsUrl, imageUrl });
    const position = order != null ? await this.placeTag(userId, id, order) : null;
    return Object.assign(existing, {
      name,
      filterable,
      docsUrl,
      imageUrl,
      ...(position != null ? { order: position } : {}),
    });
  }

  async remove(userId: string, id: string): Promise<void> {
    const tag = await this.findOwnedTag(userId, id);
    if ((await this.repository.countUsages(id)) > 0) {
      throw tagInUse();
    }
    await this.repository.hardDelete(id);
    await this.removeStoredImage(tag.imageUrl);
  }

  async list(userId: string, query: unknown): Promise<ListResult> {
    unwrap(validateTagId(userId, "user"));
    const user = await this.repository.findUser(userId);
    if (user == null || user.deletedAt != null) {
      throw userNotFound();
    }
    const parsed = unwrap(validateListQuery(query));
    const { items, total } = await this.repository.findPage(userId, parsed);
    return { items, total, ...parsed };
  }

  async get(userId: string, id: string): Promise<Tag> {
    unwrap(validateTagId(userId, "user"));
    const user = await this.repository.findUser(userId);
    if (user == null || user.deletedAt != null) {
      throw userNotFound();
    }
    const tag = await this.repository.findOneForUser(userId, id);
    if (tag == null) {
      throw tagNotFound();
    }
    return tag;
  }

  async reorder(userId: string, body: unknown): Promise<void> {
    const ids = unwrap(validateOrderIds(body));
    const tags = await this.repository.findByUser(userId);
    const owned = new Set(tags.map((tag) => tag.id));
    if (ids.some((id) => !owned.has(id))) {
      throw tagNotFound();
    }
    const listed = new Set(ids);
    const rest = tags.map((tag) => tag.id).filter((id) => !listed.has(id));
    await this.repository.renumber(userId, [...ids, ...rest]);
  }
}
