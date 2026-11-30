import type { DataSource, FindOptionsOrder } from "typeorm";
import { In, Not } from "typeorm";
import Experience from "../../../../shared/database/experience/experience.entity";
import ExperienceTranslation from "../../../../shared/database/experience/experience_translation.entity";
import Language from "../../../../shared/database/language/language.entity";
import Tag from "../../../../shared/database/tag/tag.entity";
import User from "../../../../shared/database/user/user.entity";
import type { SortOption } from "../validators/experience.validators";

export interface ExperienceFields {
  websiteUrl: string | null;
  startDate: string;
  endDate: string | null;
  imageUrl: string | null;
  order: number;
}

export interface TranslationFields {
  languageId: string;
  title: string;
  description: string;
}

export interface NewExperience extends ExperienceFields {
  id: string;
  userId: string;
  translations: TranslationFields[];
}

export interface PageRequest {
  languageId: string;
  limit: number;
  page: number;
  sort: SortOption;
}

const ORDER_BY_SORT: Record<SortOption, FindOptionsOrder<Experience>> = {
  start_date_desc: { order: "ASC", startDate: "DESC", id: "DESC" },
  start_date_asc: { order: "ASC", startDate: "ASC", id: "ASC" },
};

export default class ExperienceRepository {
  constructor(private readonly dataSource: DataSource) {}

  findLanguages(): Promise<Language[]> {
    return this.dataSource.getRepository(Language).find();
  }

  findUser(id: string): Promise<User | null> {
    return this.dataSource.getRepository(User).findOne({ where: { id } });
  }

  findById(id: string): Promise<Experience | null> {
    return this.dataSource.getRepository(Experience).findOne({
      where: { id },
      relations: { translations: true, tags: true },
    });
  }

  countByUser(userId: string): Promise<number> {
    return this.dataSource.getRepository(Experience).count({ where: { userId } });
  }

  async findOrderedIds(userId: string): Promise<string[]> {
    const experiences = await this.dataSource.getRepository(Experience).find({
      where: { userId },
      select: { id: true, order: true },
      order: { order: "ASC", id: "ASC" },
    });
    return experiences.map((experience) => experience.id);
  }

  async renumber(userId: string, ids: string[]): Promise<void> {
    const repository = this.dataSource.getRepository(Experience);
    for (const [index, id] of ids.entries()) {
      await repository.update({ id, userId }, { order: index + 1 });
    }
  }

  async create(input: NewExperience): Promise<Experience> {
    const repository = this.dataSource.getRepository(Experience);
    const experience = await repository.save(
      repository.create({
        id: input.id,
        userId: input.userId,
        websiteUrl: input.websiteUrl,
        startDate: input.startDate,
        endDate: input.endDate,
        imageUrl: input.imageUrl,
        order: input.order,
      }),
    );
    await this.saveTranslations(input.id, input.translations);
    return experience;
  }

  async saveFields(id: string, fields: ExperienceFields): Promise<void> {
    await this.dataSource.getRepository(Experience).update({ id }, fields);
  }

  async saveTranslations(id: string, translations: TranslationFields[]): Promise<void> {
    const repository = this.dataSource.getRepository(ExperienceTranslation);
    await repository.save(
      translations.map((translation) => repository.create({ id, ...translation })),
    );
    await repository.delete({
      id,
      languageId: Not(In(translations.map((translation) => translation.languageId))),
    });
  }

  findTags(userId: string, ids: string[]): Promise<Tag[]> {
    return this.dataSource.getRepository(Tag).find({ where: { id: In(ids), userId } });
  }

  async saveTags(id: string, tagIds: string[]): Promise<void> {
    const repository = this.dataSource.getRepository(Experience);
    const experience = await repository.findOne({ where: { id }, relations: { tags: true } });
    const existingIds = (experience?.tags ?? []).map((tag) => tag.id);
    const addIds = tagIds.filter((tagId) => !existingIds.includes(tagId));
    const removeIds = existingIds.filter((tagId) => !tagIds.includes(tagId));
    if (addIds.length === 0 && removeIds.length === 0) return;
    await repository
      .createQueryBuilder()
      .relation(Experience, "tags")
      .of(id)
      .addAndRemove(addIds, removeIds);
  }

  async hardDelete(id: string): Promise<void> {
    await this.dataSource.getRepository(Experience).delete({ id });
  }

  findReadOne(userId: string, id: string, languageId: string): Promise<Experience | null> {
    return this.dataSource.getRepository(Experience).findOne({
      where: {
        id,
        user: { id: userId },
        translations: { languageId },
      },
      relations: { translations: true, tags: true },
    });
  }

  async findReadPage(
    userId: string,
    request: PageRequest,
  ): Promise<{ items: Experience[]; total: number }> {
    const [items, total] = await this.dataSource.getRepository(Experience).findAndCount({
      where: {
        user: { id: userId },
        translations: { languageId: request.languageId },
      },
      relations: { translations: true, tags: true },
      order: ORDER_BY_SORT[request.sort],
      skip: (request.page - 1) * request.limit,
      take: request.limit,
    });
    return { items, total };
  }
}
