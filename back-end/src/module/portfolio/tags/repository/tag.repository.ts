import { type DataSource, type FindOptionsWhere, IsNull, Not, Raw } from "typeorm";
import Article from "../../../../shared/database/article/article.entity";
import Project from "../../../../shared/database/project/project.entity";
import Tag from "../../../../shared/database/tag/tag.entity";
import User from "../../../../shared/database/user/user.entity";

type NewTag = Pick<Tag, "id" | "name" | "filterable" | "imageUrl" | "docsUrl" | "userId" | "order">;
type TagChanges = Partial<Pick<Tag, "name" | "filterable" | "imageUrl" | "docsUrl">>;
type PageQuery = {
  filterable: boolean | null;
  image: boolean | null;
  docs: boolean | null;
  limit: number;
  page: number;
};

export default class TagRepository {
  constructor(private readonly dataSource: DataSource) {}

  private get repository() {
    return this.dataSource.getRepository(Tag);
  }

  async findById(id: string): Promise<Tag | null> {
    return this.repository.findOne({ where: { id } });
  }

  async findByUserAndName(userId: string, name: string, excludeId?: string): Promise<Tag | null> {
    const where: FindOptionsWhere<Tag> = {
      userId,
      name: Raw((alias) => `LOWER(${alias}) = LOWER(:name)`, { name }),
    };
    if (excludeId != null) {
      where.id = Not(excludeId);
    }
    return this.repository.findOne({ where });
  }

  async create(tag: NewTag): Promise<Tag> {
    return this.repository.save(this.repository.create(tag));
  }

  async saveFields(id: string, changes: TagChanges): Promise<void> {
    await this.repository.update({ id }, changes);
  }

  async hardDelete(id: string): Promise<void> {
    await this.repository.delete({ id });
  }

  async countUsages(id: string): Promise<number> {
    const projects = await this.dataSource.getRepository(Project).count({
      where: { tags: { id } },
    });
    const articles = await this.dataSource
      .getRepository(Article)
      .createQueryBuilder("article")
      .innerJoin("article.tags", "tag", "tag.id = :id", { id })
      .where("article.isDeleted = :isDeleted", { isDeleted: false })
      .getCount();
    return projects + articles;
  }

  async findPage(userId: string, query: PageQuery): Promise<{ items: Tag[]; total: number }> {
    const where: FindOptionsWhere<Tag> = { userId };
    if (query.filterable) {
      where.filterable = true;
    }
    if (query.image) {
      where.imageUrl = Not(IsNull());
    }
    if (query.docs) {
      where.docsUrl = Not(IsNull());
    }
    const [items, total] = await this.repository.findAndCount({
      where,
      order: { order: "ASC", name: "ASC" },
      skip: (query.page - 1) * query.limit,
      take: query.limit,
    });
    return { items, total };
  }

  async findByUser(userId: string): Promise<Tag[]> {
    return this.repository.find({
      where: { userId },
      order: { order: "ASC", name: "ASC" },
    });
  }

  async countByUser(userId: string): Promise<number> {
    return this.repository.count({ where: { userId } });
  }

  async renumber(userId: string, orderedIds: string[]): Promise<void> {
    await this.dataSource.transaction(async (manager) => {
      for (const [index, id] of orderedIds.entries()) {
        await manager.update(Tag, { id, userId }, { order: index + 1 });
      }
    });
  }

  async findOneForUser(userId: string, id: string): Promise<Tag | null> {
    return this.repository.findOne({
      where: { id, userId },
      order: { order: "ASC", name: "ASC" },
    });
  }

  async findUser(userId: string): Promise<User | null> {
    return this.dataSource.getRepository(User).findOne({ where: { id: userId } });
  }
}
