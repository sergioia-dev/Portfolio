import type { DataSource, Repository } from "typeorm";
import type { PortfolioSummary } from "../../module/portfolio/summary/service/summary.service";
import PortfolioCacheEntity from "../database/cache/portfolio_cache.entity";

export const PORTFOLIO_CACHE_TTL_MS = 60 * 60 * 1000;

export const portfolioCacheLanguage = (language: string | undefined): string =>
  language?.trim().toLowerCase() || "default";

export interface PortfolioCache {
  get(userId: string, language: string): Promise<PortfolioSummary | null>;
  set(userId: string, language: string, value: PortfolioSummary): Promise<void>;
  invalidate(userId: string): Promise<void>;
}

class PostgresPortfolioCache implements PortfolioCache {
  private readonly repository: Repository<PortfolioCacheEntity>;

  constructor(dataSource: DataSource) {
    this.repository = dataSource.getRepository(PortfolioCacheEntity);
  }

  async get(userId: string, language: string): Promise<PortfolioSummary | null> {
    try {
      const row = await this.repository.findOne({ where: { userId, language } });

      if (!row || Date.now() - row.createdAt.getTime() > PORTFOLIO_CACHE_TTL_MS) {
        return null;
      }

      return row.payload as unknown as PortfolioSummary;
    } catch (error) {
      console.error("!!! Portfolio cache error :\n", error);
      return null;
    }
  }

  async set(userId: string, language: string, value: PortfolioSummary): Promise<void> {
    try {
      await this.repository
        .createQueryBuilder()
        .insert()
        .values({
          userId,
          language,
          payload: value,
          createdAt: new Date(),
        })
        .orUpdate(["payload", "created_at"], ["user_id", "language"])
        .execute();
    } catch (error) {
      console.error("!!! Portfolio cache error :\n", error);
    }
  }

  async invalidate(userId: string): Promise<void> {
    try {
      await this.repository.delete({ userId });
    } catch (error) {
      console.error("!!! Portfolio cache error :\n", error);
    }
  }
}

class NoopPortfolioCache implements PortfolioCache {
  async get(): Promise<PortfolioSummary | null> {
    return null;
  }

  async set(): Promise<void> {
    return;
  }

  async invalidate(): Promise<void> {
    return;
  }
}

export const createPortfolioCache = (dataSource: DataSource): PortfolioCache =>
  new PostgresPortfolioCache(dataSource);

export const noopPortfolioCache = (): PortfolioCache => new NoopPortfolioCache();
