import type { DataSource, EntityManager } from "typeorm";
import { In, Not } from "typeorm";
import Article from "../../../shared/database/article/article.entity";
import ArticleTranslation from "../../../shared/database/article/article_translation.entity";
import Language from "../../../shared/database/language/language.entity";
import Tag from "../../../shared/database/tag/tag.entity";
import User from "../../../shared/database/user/user.entity";
import type { SortOption } from "../validators/article.validators";

export interface TranslationFields {
  languageId: string;
  title: string;
  description: string;
  rawMarkdown: string;
  renderedHtml: string;
  updatedAt: Date;
}

export interface ArticleLink {
  id: string;
  title: string;
  imageUrl: string;
  createdAt: Date;
}
export interface NewArticle {
  id: string;
  userId: string;
  imageUrl: string;
  parentId: string | null;
  tagIds: string[];
  translations: TranslationFields[];
}

export interface PageRequest {
  languageId: string;
  tagIds: string[];
  match: string | null;
  limit: number;
  page: number;
  sort: SortOption;
  includeChildren: boolean;
}

const ORDER_BY_QUERY: Record<SortOption, { column: string; direction: "ASC" | "DESC" }> = {
  updated_at_desc: { column: "translation.updatedAt", direction: "DESC" },
  updated_at_asc: { column: "translation.updatedAt", direction: "ASC" },
  title_asc: { column: "translation.title", direction: "ASC" },
};

const LIKE_SPECIAL = /[\\%_]/g;

const escapeLike = (value: string): string => value.replace(LIKE_SPECIAL, (char) => `\\${char}`);

export default class ArticleRepository {
  constructor(private readonly dataSource: DataSource) {}

  findLanguages(): Promise<Language[]> {
    return this.dataSource.getRepository(Language).find();
  }

  findUser(id: string): Promise<User | null> {
    return this.dataSource.getRepository(User).findOne({ where: { id } });
  }

  findTags(userId: string, ids: string[]): Promise<Tag[]> {
    return this.dataSource.getRepository(Tag).find({ where: { id: In(ids), userId } });
  }

  findById(id: string): Promise<Article | null> {
    return this.dataSource.getRepository(Article).findOne({
      where: { id, isDeleted: false },
      relations: { translations: true, tags: true },
    });
  }

  findOwned(id: string, userId: string): Promise<Article | null> {
    return this.dataSource.getRepository(Article).findOne({
      where: { id, user: { id: userId } },
      relations: { translations: true, tags: true },
    });
  }

  async create(input: NewArticle): Promise<void> {
    await this.dataSource.transaction(async (manager) => {
      const articles = manager.getRepository(Article);
      await articles.save(
        articles.create({
          id: input.id,
          userId: input.userId,
          imageUrl: input.imageUrl,
          parentId: input.parentId,
        }),
      );
      await this.saveTranslations(manager, input.id, input.translations);
      if (input.tagIds.length > 0) {
        await articles
          .createQueryBuilder()
          .relation(Article, "tags")
          .of(input.id)
          .add(input.tagIds);
      }
    });
  }

  async update(
    id: string,
    translations: TranslationFields[],
    tagIds: string[],
    parentId: string | null,
    imageUrl: string,
  ): Promise<void> {
    await this.dataSource.transaction(async (manager) => {
      await this.saveTranslations(manager, id, translations);

      const articles = manager.getRepository(Article);
      await articles.update({ id }, { imageUrl, parentId });
      const article = await articles.findOne({ where: { id }, relations: { tags: true } });
      const existingIds = (article?.tags ?? []).map((tag) => tag.id);
      const addIds = tagIds.filter((tagId) => !existingIds.includes(tagId));
      const removeIds = existingIds.filter((tagId) => !tagIds.includes(tagId));
      if (addIds.length === 0 && removeIds.length === 0) return;
      await articles
        .createQueryBuilder()
        .relation(Article, "tags")
        .of(id)
        .addAndRemove(addIds, removeIds);
    });
  }

  async softDelete(id: string): Promise<void> {
    await this.dataSource
      .getRepository(Article)
      .update({ id }, { isDeleted: true, deletedAt: new Date() });
  }

  findActive(id: string, userId: string): Promise<Article | null> {
    return this.dataSource.getRepository(Article).findOne({
      where: { id, userId, isDeleted: false },
    });
  }

  async findAncestors(id: string, languageId: string | null): Promise<ArticleLink[]> {
    const rows: Array<{
      id: string;
      imageUrl: string;
      createdAt: Date;
      title: string | null;
    }> = await this.dataSource.query(
      `WITH RECURSIVE chain AS (
         SELECT node.id, node.parent_id, 0 AS depth
           FROM "articles_id" node
          WHERE node.id = $1 AND node.is_deleted = false
         UNION ALL
         SELECT parent.id, parent.parent_id, chain.depth + 1
           FROM "articles_id" parent
           JOIN chain ON parent.id = chain.parent_id
          WHERE parent.is_deleted = false AND chain.depth < 32
       )
       SELECT chain.id, link.image_url AS "imageUrl", link.created_at AS "createdAt",
              translation.title
         FROM chain
         JOIN "articles_id" link ON link.id = chain.id
         LEFT JOIN "articles" translation
           ON translation.id = chain.id AND translation.language_id = $2
        WHERE chain.depth > 0
        ORDER BY chain.depth DESC`,
      [id, languageId],
    );

    return rows.map((row) => ({
      id: row.id,
      title: row.title ?? "",
      imageUrl: row.imageUrl,
      createdAt: row.createdAt,
    }));
  }

  async findChildren(parentId: string, languageId: string): Promise<ArticleLink[]> {
    const articles = await this.dataSource.getRepository(Article).find({
      where: { parentId, isDeleted: false },
      relations: { translations: true },
      order: { createdAt: "ASC", id: "ASC" },
    });

    return articles.map((article) => ({
      id: article.id,
      title: article.translations.find(({ languageId: id }) => id === languageId)?.title ?? "",
      imageUrl: article.imageUrl,
      createdAt: article.createdAt,
    }));
  }

  async softDeleteTree(id: string): Promise<void> {
    await this.dataSource.query(
      `WITH RECURSIVE subtree AS (
         SELECT node.id, 0 AS depth FROM "articles_id" node WHERE node.id = $1
         UNION ALL
         SELECT child.id, subtree.depth + 1
           FROM "articles_id" child
           JOIN subtree ON child.parent_id = subtree.id
          WHERE subtree.depth < 32
       )
       UPDATE "articles_id" SET "is_deleted" = true, "deleted_at" = now()
       WHERE id IN (SELECT id FROM subtree) AND "is_deleted" = false`,
      [id],
    );
  }

  findReadOne(userId: string, id: string, languageId: string): Promise<Article | null> {
    return this.dataSource.getRepository(Article).findOne({
      where: { id, isDeleted: false, user: { id: userId }, translations: { languageId } },
      relations: { translations: true, tags: true },
    });
  }

  async findReadPage(
    userId: string,
    request: PageRequest,
  ): Promise<{ items: Article[]; total: number }> {
    const builder = this.dataSource
      .getRepository(Article)
      .createQueryBuilder("article")
      .innerJoinAndSelect(
        "article.translations",
        "translation",
        "translation.languageId = :languageId",
        { languageId: request.languageId },
      )
      .leftJoinAndSelect("article.tags", "tag")
      .where("article.isDeleted = false")
      .andWhere("article.userId = :userId", { userId });

    if (!request.includeChildren) {
      builder.andWhere("article.parentId IS NULL");
    }

    if (request.match !== null) {
      builder.andWhere("translation.title ILIKE :match", {
        match: `%${escapeLike(request.match)}%`,
      });
    }

    request.tagIds.forEach((tagId, index) => {
      const alias = `tag_filter_${index}`;
      builder.andWhere(
        `EXISTS (${builder
          .subQuery()
          .select("1")
          .from("article_tags", alias)
          .where(`"${alias}"."article_id" = article.id`)
          .andWhere(`"${alias}"."tag_id" = :${alias}`)
          .getQuery()})`,
        { [alias]: tagId },
      );
    });

    const order = ORDER_BY_QUERY[request.sort];

    const [items, total] = await builder
      .orderBy(order.column, order.direction)
      .addOrderBy("article.id", "ASC")
      .skip((request.page - 1) * request.limit)
      .take(request.limit)
      .getManyAndCount();

    return { items, total };
  }

  private async saveTranslations(
    manager: EntityManager,
    id: string,
    translations: TranslationFields[],
  ): Promise<void> {
    const repository = manager.getRepository(ArticleTranslation);
    await repository.save(
      translations.map((translation) => repository.create({ id, ...translation })),
    );
    await repository.delete({
      id,
      languageId: Not(In(translations.map((translation) => translation.languageId))),
    });
  }
}
