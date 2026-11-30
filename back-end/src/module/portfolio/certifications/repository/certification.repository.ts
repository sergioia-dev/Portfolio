import { type DataSource, In, Not, Raw } from "typeorm";
import Certification from "../../../../shared/database/certification/certification.entity";
import CertificationTranslation from "../../../../shared/database/certification/certification_translation.entity";
import Language from "../../../../shared/database/language/language.entity";
import User from "../../../../shared/database/user/user.entity";

type NewCertification = Pick<Certification, "id" | "documentUrl" | "userId">;
type CertificationChanges = Partial<Pick<Certification, "documentUrl">>;
export type TranslationRow = { languageId: string; title: string; description: string };
type PageQuery = { languageId: string; limit: number; page: number };

export default class CertificationRepository {
  constructor(private readonly dataSource: DataSource) {}

  private get repository() {
    return this.dataSource.getRepository(Certification);
  }

  private get translationRepository() {
    return this.dataSource.getRepository(CertificationTranslation);
  }

  async findLanguages(): Promise<Language[]> {
    return this.dataSource.getRepository(Language).find({ order: { name: "ASC" } });
  }

  async findById(id: string): Promise<Certification | null> {
    return this.repository.findOne({ where: { id }, relations: { translations: true } });
  }

  async findByUserAndTitle(
    userId: string,
    languageId: string,
    title: string,
    excludeId?: string,
  ): Promise<CertificationTranslation | null> {
    const where: Record<string, unknown> = {
      languageId,
      title: Raw((alias) => `LOWER(${alias}) = LOWER(:title)`, { title }),
      certification: { userId },
    };
    if (excludeId != null) {
      where.id = Not(excludeId);
    }
    return this.translationRepository.findOne({
      where,
      relations: { certification: true },
    });
  }

  async create(certification: NewCertification): Promise<Certification> {
    return this.repository.save(this.repository.create(certification));
  }

  async saveFields(id: string, changes: CertificationChanges): Promise<void> {
    await this.repository.update({ id }, changes);
  }

  async saveTranslations(id: string, translations: TranslationRow[]): Promise<void> {
    await this.translationRepository.save(
      translations.map((translation) => this.translationRepository.create({ id, ...translation })),
    );
    await this.translationRepository.delete({
      id,
      languageId: Not(In(translations.map((translation) => translation.languageId))),
    });
  }

  async hardDelete(id: string): Promise<void> {
    await this.repository.delete({ id });
  }

  async findPage(
    userId: string,
    query: PageQuery,
  ): Promise<{ items: Certification[]; total: number }> {
    const [items, total] = await this.repository
      .createQueryBuilder("certification")
      .innerJoinAndSelect(
        "certification.translations",
        "translation",
        "translation.languageId = :languageId",
        { languageId: query.languageId },
      )
      .where("certification.userId = :userId", { userId })
      .orderBy("translation.title", "ASC")
      .addOrderBy("certification.id", "ASC")
      .skip((query.page - 1) * query.limit)
      .take(query.limit)
      .getManyAndCount();
    return { items, total };
  }

  async findOneForUser(
    userId: string,
    id: string,
    languageId: string,
  ): Promise<Certification | null> {
    return this.repository.findOne({
      where: { id, userId, translations: { languageId } },
      relations: { translations: true },
    });
  }

  async findUser(userId: string): Promise<User | null> {
    return this.dataSource.getRepository(User).findOne({ where: { id: userId } });
  }
}
