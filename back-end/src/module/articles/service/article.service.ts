import { randomUUID } from "node:crypto";
import { marked } from "marked";
import sanitizeHtml from "sanitize-html";
import type Article from "../../../shared/database/article/article.entity";
import type Language from "../../../shared/database/language/language.entity";
import type Tag from "../../../shared/database/tag/tag.entity";
import {
  createObject,
  deleteObject,
  objectPathFromUrl,
} from "../../../shared/object-storage/object_storage";
import {
  articleNotFound,
  invalidField,
  invalidImage,
  languageNotFound,
  missingField,
  preconditionFailed,
  tagNotFound,
  userNotFound,
} from "../errors/article.errors";
import type ArticleRepository from "../repository/article.repository";
import type { ArticleLink, TranslationFields } from "../repository/article.repository";
import type { ArticleInput, ListPaging, TranslationInput } from "../validators/article.validators";
import {
  detectImageFormat,
  parseMultipartFields,
  validateArticleBody,
  validateArticleContent,
  validateArticleId,
  validateImage,
  validateLanguageQuery,
  validateListFilter,
  validateListPaging,
  validateOnlyHtml,
  validateUserId,
} from "../validators/article.validators";

export interface ArticleTagResponse {
  id: string;
  name: string;
}

export interface ArticleTranslationResponse {
  language: string;
  title: string;
  description: string;
  rawMarkdown: string;
  renderedHtml: string;
  updatedAt: Date;
}

export interface ArticleTranslationSummary {
  language: string;
  title: string;
  description: string;
  updatedAt: Date;
}

export interface ArticleDetailResponse {
  id: string;
  imageUrl: string;
  parentId: string | null;
  tags: ArticleTagResponse[];
  translations: ArticleTranslationResponse[];
}

export interface ArticleSummaryResponse {
  id: string;
  imageUrl: string;
  parentId: string | null;
  tags: ArticleTagResponse[];
  translation: ArticleTranslationSummary;
}

export interface ArticleGetResponse {
  id: string;
  imageUrl: string;
  parentId: string | null;
  createdAt: Date;
  ancestors: ArticleLink[];
  children: ArticleLink[];
  tags: ArticleTagResponse[];
  translation: ArticleTranslationResponse | Omit<ArticleTranslationResponse, "rawMarkdown">;
}

export interface ArticlePage {
  items: ArticleSummaryResponse[];
  meta: {
    userId: string;
    language: string;
    page: number;
    limit: number;
    total: number;
    total_pages: number;
  };
}

type UploadedImage = { buffer: Buffer };

export interface ArticleImageStorage {
  createObject: typeof createObject;
  deleteObject: typeof deleteObject;
}

const defaultStorage: ArticleImageStorage = { createObject, deleteObject };

const MARKDOWN_TAGS = [
  "h1",
  "h2",
  "h3",
  "h4",
  "h5",
  "h6",
  "p",
  "br",
  "hr",
  "strong",
  "em",
  "del",
  "blockquote",
  "ul",
  "ol",
  "li",
  "a",
  "code",
  "pre",
  "table",
  "thead",
  "tbody",
  "tr",
  "th",
  "td",
];

const MARKDOWN_ATTRIBUTES = {
  a: ["href", "title"],
  code: ["class"],
};

export const renderMarkdown = (raw: string): string =>
  sanitizeHtml(marked.parse(raw), {
    allowedTags: MARKDOWN_TAGS,
    allowedAttributes: MARKDOWN_ATTRIBUTES,
    allowedSchemes: ["http", "https", "mailto"],
    allowProtocolRelative: false,
  });

const toLanguage = (languages: Language[], name: string): Language => {
  const language = languages.find(
    (candidate) => candidate.name.toUpperCase() === name.trim().toUpperCase(),
  );
  if (language === undefined) throw languageNotFound();
  return language;
};

const toTags = (tags: Tag[]): ArticleTagResponse[] =>
  tags.map((tag) => ({ id: tag.id, name: tag.name }));

const toTranslations = (
  translations: TranslationInput[],
  languages: Language[],
  existing: TranslationFields[],
): TranslationFields[] => {
  const previous = new Map(existing.map((translation) => [translation.languageId, translation]));
  return translations.map((translation) => {
    const language = toLanguage(languages, translation.language);
    const before = previous.get(language.id);
    const changed = before === undefined || before.rawMarkdown !== translation.rawMarkdown;
    return {
      languageId: language.id,
      title: translation.title,
      description: translation.description,
      rawMarkdown: translation.rawMarkdown,
      renderedHtml: changed ? renderMarkdown(translation.rawMarkdown) : before.renderedHtml,
      updatedAt: changed ? new Date() : before.updatedAt,
    };
  });
};

const languageNames = (languages: Language[]): Map<string, string> =>
  new Map(languages.map((language) => [language.id, language.name]));

const toTranslation = (
  translation: TranslationFields,
  names: Map<string, string>,
): ArticleTranslationResponse => ({
  language: names.get(translation.languageId) ?? "",
  title: translation.title,
  description: translation.description,
  rawMarkdown: translation.rawMarkdown,
  renderedHtml: translation.renderedHtml,
  updatedAt: translation.updatedAt,
});

const toDetail = (article: Article, languages: Language[]): ArticleDetailResponse => {
  const names = languageNames(languages);
  return {
    id: article.id,
    imageUrl: article.imageUrl,
    parentId: article.parentId,
    tags: toTags(article.tags),
    translations: article.translations.map((translation) => toTranslation(translation, names)),
  };
};

export default class ArticleService {
  constructor(
    private readonly repository: ArticleRepository,
    private readonly storage: ArticleImageStorage = defaultStorage,
  ) {}

  async create(
    userId: string,
    body: unknown,
    file: UploadedImage | undefined,
  ): Promise<ArticleDetailResponse> {
    const image = this.readImage(file);
    if (image === null) throw missingField();

    const languages = await this.repository.findLanguages();
    const input = this.parseBody(body, languages);
    const tags = await this.findOwnedTags(userId, input.tagIds);
    const parentId = await this.resolveParent(userId, input.parentId);
    validateArticleContent(input);

    const id = randomUUID();
    const imageUrl = await this.storeImage(userId, image);
    try {
      await this.repository.create({
        id,
        userId,
        imageUrl,
        parentId,
        tagIds: tags.map((tag) => tag.id),
        translations: toTranslations(input.translations, languages, []),
      });
    } catch (error) {
      await this.removeStoredImage(imageUrl);
      throw error;
    }
    const created = await this.repository.findById(id);
    if (created === null) throw articleNotFound();
    return toDetail(created, languages);
  }

  async update(
    userId: string,
    id: string,
    body: unknown,
    file: UploadedImage | undefined,
    ifMatch: string | null,
  ): Promise<ArticleDetailResponse> {
    validateArticleId(id);
    const existing = await this.repository.findById(id);
    if (existing === null || existing.userId !== userId) throw articleNotFound();
    if (ifMatch !== null && ifMatch !== this.latestUpdatedAt(existing).toISOString()) {
      throw preconditionFailed();
    }

    const languages = await this.repository.findLanguages();
    const input = this.parseBody(body, languages);
    const tags = await this.findOwnedTags(userId, input.tagIds);
    const parentId = await this.resolveParent(
      userId,
      input.parentId === undefined ? existing.parentId : input.parentId,
      id,
    );
    validateArticleContent(input);
    const image = this.readImage(file);

    const previousImageUrl = existing.imageUrl;
    const imageUrl = image === null ? previousImageUrl : await this.storeImage(userId, image);
    try {
      await this.repository.update(
        id,
        toTranslations(input.translations, languages, existing.translations),
        tags.map((tag) => tag.id),
        parentId,
        imageUrl,
      );
    } catch (error) {
      if (image !== null) await this.removeStoredImage(imageUrl);
      throw error;
    }
    if (image !== null) await this.removeStoredImage(previousImageUrl);

    const updated = await this.repository.findById(id);
    if (updated === null) throw articleNotFound();
    return toDetail(updated, languages);
  }

  async remove(userId: string, id: string, ifMatch: string | null): Promise<void> {
    validateArticleId(id);
    const existing = await this.repository.findOwned(id, userId);
    if (existing === null) throw articleNotFound();
    if (ifMatch !== null && ifMatch !== this.latestUpdatedAt(existing).toISOString()) {
      throw preconditionFailed();
    }
    if (existing.isDeleted) return;
    await this.repository.softDeleteTree(id);
  }

  async list(userId: string, query: unknown): Promise<ArticlePage> {
    validateUserId(userId);
    const user = await this.repository.findUser(userId);
    if (user === null || user.isDeleted) throw userNotFound();

    const languages = await this.repository.findLanguages();
    const filter = this.unwrap(
      validateListFilter(
        query,
        languages.map(({ name }) => name),
      ),
    );
    const paging = this.unwrap(validateListPaging(query));
    const language = toLanguage(languages, filter.language);
    await this.findOwnedTags(userId, filter.tagIds);

    const page = await this.repository.findReadPage(userId, {
      languageId: language.id,
      tagIds: filter.tagIds,
      match: filter.match,
      includeChildren: filter.includeChildren,
      ...paging,
    });
    const names = languageNames(languages);
    return {
      items: page.items.map((article) => this.toSummary(article, names)),
      meta: this.toMeta(userId, language.name, paging, page.total),
    };
  }

  async get(userId: string, id: string, query: unknown): Promise<ArticleGetResponse> {
    validateUserId(userId);
    validateArticleId(id);
    const user = await this.repository.findUser(userId);
    if (user === null || user.isDeleted) throw userNotFound();

    const existing = await this.repository.findOwned(id, userId);
    if (existing === null || existing.isDeleted) throw articleNotFound();

    const languages = await this.repository.findLanguages();
    const language = toLanguage(
      languages,
      this.unwrap(
        validateLanguageQuery(
          query,
          languages.map(({ name }) => name),
        ),
      ),
    );
    const onlyHtml = validateOnlyHtml(query);

    const article = await this.repository.findReadOne(userId, id, language.id);
    if (article === null) throw articleNotFound();
    const translation = article.translations.find(
      (candidate) => candidate.languageId === language.id,
    );
    if (translation === undefined) throw articleNotFound();

    const response = toTranslation(translation, languageNames(languages));
    const { rawMarkdown, ...withoutMarkdown } = response;
    const [ancestors, children] = await Promise.all([
      this.repository.findAncestors(id, language.id),
      this.repository.findChildren(id, language.id),
    ]);
    return {
      id: article.id,
      imageUrl: article.imageUrl,
      parentId: article.parentId,
      createdAt: article.createdAt,
      tags: toTags(article.tags),
      translation: onlyHtml ? withoutMarkdown : response,
      ancestors,
      children,
    };
  }

  private parseBody(body: unknown, languages: Language[]): ArticleInput {
    const fields = this.unwrap(parseMultipartFields(body));
    return this.unwrap(
      validateArticleBody(
        fields,
        languages.map(({ name }) => name),
      ),
    );
  }

  private readImage(file: UploadedImage | undefined): Buffer | null {
    return this.unwrap(validateImage(file?.buffer));
  }

  private async storeImage(userId: string, image: Buffer): Promise<string> {
    const format = detectImageFormat(image);
    if (format === null) throw invalidImage();
    return this.storage.createObject(
      `articles/${userId}/${randomUUID()}.${format.extension}`,
      image,
      format.contentType,
    );
  }

  private async removeStoredImage(imageUrl: string): Promise<void> {
    if (!imageUrl) return;
    try {
      await this.storage.deleteObject(objectPathFromUrl(imageUrl));
    } catch (error) {
      console.error("!!! Error deleting article image :\n", error);
    }
  }

  private unwrap<T>(result: { value: T } | { error: Error }): T {
    if ("error" in result) throw result.error;
    return result.value;
  }

  private async findOwnedTags(userId: string, tagIds: string[]): Promise<Tag[]> {
    if (tagIds.length === 0) return [];
    const tags = await this.repository.findTags(userId, tagIds);
    if (tags.length !== tagIds.length) throw tagNotFound();
    const byId = new Map(tags.map((tag) => [tag.id, tag]));
    return tagIds.map((tagId) => byId.get(tagId) as Tag);
  }

  private latestUpdatedAt(article: Article): Date {
    return new Date(
      Math.max(...article.translations.map((translation) => translation.updatedAt.getTime())),
    );
  }

  private async resolveParent(
    userId: string,
    parentId: string | null | undefined,
    selfId: string | null = null,
  ): Promise<string | null> {
    if (parentId === undefined || parentId === null) return null;
    if (parentId === selfId) throw invalidField("parent_id");

    const ancestors = await this.repository.findAncestors(parentId, null);
    if (selfId !== null && ancestors.some(({ id }) => id === selfId)) {
      throw invalidField("parent_id");
    }

    const parent = await this.repository.findActive(parentId, userId);
    if (parent === null) throw articleNotFound();
    return parent.id;
  }

  private toSummary(article: Article, names: Map<string, string>): ArticleSummaryResponse {
    const [translation] = article.translations;
    if (translation === undefined) throw articleNotFound();
    return {
      id: article.id,
      imageUrl: article.imageUrl,
      parentId: article.parentId,
      tags: toTags(article.tags),
      translation: {
        language: names.get(translation.languageId) ?? "",
        title: translation.title,
        description: translation.description,
        updatedAt: translation.updatedAt,
      },
    };
  }

  private toMeta(
    userId: string,
    language: string,
    paging: ListPaging,
    total: number,
  ): ArticlePage["meta"] {
    return {
      userId,
      language,
      page: paging.page,
      limit: paging.limit,
      total,
      total_pages: Math.ceil(total / paging.limit),
    };
  }
}
