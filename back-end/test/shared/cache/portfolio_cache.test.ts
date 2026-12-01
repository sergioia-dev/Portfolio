import type { DataSource } from "typeorm";
import type { PortfolioSummary } from "../../../src/module/portfolio/summary/service/summary.service";
import {
  createPortfolioCache,
  noopPortfolioCache,
  PORTFOLIO_CACHE_TTL_MS,
  portfolioCacheLanguage,
} from "../../../src/shared/cache/portfolio_cache";

const summary = { user: { id: "user-1" } } as unknown as PortfolioSummary;

const build = () => {
  const insert = {
    values: jest.fn(),
    orUpdate: jest.fn(),
    execute: jest.fn().mockResolvedValue({}),
  };
  insert.values.mockReturnValue(insert);
  insert.orUpdate.mockReturnValue(insert);

  const repository = {
    findOne: jest.fn(),
    delete: jest.fn().mockResolvedValue({ affected: 2 }),
    createQueryBuilder: jest.fn().mockReturnValue({ insert: jest.fn().mockReturnValue(insert) }),
  };
  const dataSource = { getRepository: jest.fn().mockReturnValue(repository) };

  return {
    cache: createPortfolioCache(dataSource as unknown as DataSource),
    repository,
    insert,
  };
};

describe("portfolioCacheLanguage", () => {
  it("normalizes and falls back to the default bucket", () => {
    expect(portfolioCacheLanguage(" English ")).toBe("english");
    expect(portfolioCacheLanguage(undefined)).toBe("default");
    expect(portfolioCacheLanguage("   ")).toBe("default");
  });
});

describe("PostgresPortfolioCache", () => {
  it("returns a fresh payload", async () => {
    const { cache, repository } = build();
    repository.findOne.mockResolvedValue({ payload: summary, createdAt: new Date() });

    await expect(cache.get("user-1", "english")).resolves.toBe(summary);
    expect(repository.findOne).toHaveBeenCalledWith({
      where: { userId: "user-1", language: "english" },
    });
  });

  it("drops payloads older than the ttl", async () => {
    const { cache, repository } = build();
    repository.findOne.mockResolvedValue({
      payload: summary,
      createdAt: new Date(Date.now() - PORTFOLIO_CACHE_TTL_MS - 1),
    });

    await expect(cache.get("user-1", "english")).resolves.toBeNull();
  });

  it("keeps working when the database fails", async () => {
    const { cache, repository, insert } = build();
    repository.findOne.mockRejectedValue(new Error("boom"));
    repository.delete.mockRejectedValue(new Error("boom"));
    insert.execute.mockRejectedValue(new Error("boom"));
    jest.spyOn(console, "error").mockImplementation(() => undefined);

    await expect(cache.get("user-1", "english")).resolves.toBeNull();
    await expect(cache.set("user-1", "english", summary)).resolves.toBeUndefined();
    await expect(cache.invalidate("user-1")).resolves.toBeUndefined();
  });

  it("refreshes the row on write", async () => {
    const { cache, insert } = build();

    await cache.set("user-1", "english", summary);

    expect(insert.values).toHaveBeenCalledWith({
      userId: "user-1",
      language: "english",
      payload: summary,
      createdAt: expect.any(Date),
    });
    expect(insert.orUpdate).toHaveBeenCalledWith(
      ["payload", "created_at"],
      ["user_id", "language"],
    );
  });

  it("drops every language of a user on invalidation", async () => {
    const { cache, repository } = build();

    await cache.invalidate("user-1");

    expect(repository.delete).toHaveBeenCalledWith({ userId: "user-1" });
  });
});

describe("noopPortfolioCache", () => {
  it("never caches", async () => {
    const cache = noopPortfolioCache();

    await expect(cache.get("user-1", "english")).resolves.toBeNull();
    await expect(cache.set("user-1", "english", summary)).resolves.toBeUndefined();
    await expect(cache.invalidate("user-1")).resolves.toBeUndefined();
  });
});
