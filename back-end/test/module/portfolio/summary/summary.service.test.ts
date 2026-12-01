import type ArticleService from "../../../../src/module/articles/service/article.service";
import type CertificationService from "../../../../src/module/portfolio/certifications/service/certification.service";
import type ContributionService from "../../../../src/module/portfolio/contributions/service/contribution.service";
import type ExperienceService from "../../../../src/module/portfolio/experiences/service/experience.service";
import type ProjectService from "../../../../src/module/portfolio/projects/service/project.service";
import SummaryService from "../../../../src/module/portfolio/summary/service/summary.service";
import type TagService from "../../../../src/module/portfolio/tags/service/tag.service";
import type UserService from "../../../../src/module/users/service/user.service";
import type { PortfolioCache } from "../../../../src/shared/cache/portfolio_cache";

const page = <T>(items: T[], language = "English") => ({
  items,
  meta: { userId: "user-1", language, page: 1, limit: 20, total: items.length, total_pages: 1 },
});

const build = () => {
  const userService = { getPublicProfile: jest.fn().mockResolvedValue({ id: "user-1" }) };
  const tagService = {
    list: jest.fn().mockResolvedValue({ items: [{ id: "tag-1", name: "React" }], total: 1 }),
  };
  const experienceService = { list: jest.fn().mockResolvedValue(page([{ id: "exp-1" }])) };
  const projectService = { list: jest.fn().mockResolvedValue(page([{ id: "proj-1" }])) };
  const contributionService = { list: jest.fn().mockResolvedValue(page([{ id: "cont-1" }])) };
  const certificationService = {
    list: jest.fn().mockResolvedValue({ items: [{ id: "cert-1" }], total: 1 }),
  };
  const articleService = { list: jest.fn().mockResolvedValue(page([{ id: "art-1" }])) };
  const cache = {
    get: jest.fn().mockResolvedValue(null),
    set: jest.fn().mockResolvedValue(undefined),
    invalidate: jest.fn().mockResolvedValue(undefined),
  };
  const service = new SummaryService(
    userService as unknown as UserService,
    tagService as unknown as TagService,
    experienceService as unknown as ExperienceService,
    projectService as unknown as ProjectService,
    contributionService as unknown as ContributionService,
    certificationService as unknown as CertificationService,
    articleService as unknown as ArticleService,
    cache as unknown as PortfolioCache,
  );
  return {
    service,
    userService,
    tagService,
    experienceService,
    projectService,
    contributionService,
    certificationService,
    articleService,
    cache,
  };
};

describe("SummaryService", () => {
  it("asks every section for its fixed query and flattens the items", async () => {
    const mocks = build();

    const result = await mocks.service.get("user-1", "English");

    expect(result).toEqual({
      user: { id: "user-1" },
      tags: [{ id: "tag-1", name: "React" }],
      experiences: [{ id: "exp-1" }],
      projects: [{ id: "proj-1" }],
      contributions: [{ id: "cont-1" }],
      certifications: [{ id: "cert-1" }],
      articles: [{ id: "art-1" }],
      meta: { language: "English" },
    });
    expect(mocks.userService.getPublicProfile).toHaveBeenCalledWith("user-1");
    expect(mocks.tagService.list).toHaveBeenCalledWith("user-1", {
      filterable: "true",
      image: "true",
      docs: "true",
    });
    expect(mocks.experienceService.list).toHaveBeenCalledWith("user-1", {
      language: "English",
      sort: "start_date_desc",
    });
    expect(mocks.projectService.list).toHaveBeenCalledWith("user-1", {
      language: "English",
      sort: "order_asc",
    });
    expect(mocks.contributionService.list).toHaveBeenCalledWith("user-1", {
      language: "English",
      sort: "title_asc",
    });
    expect(mocks.certificationService.list).toHaveBeenCalledWith("user-1", { language: "English" });
    expect(mocks.articleService.list).toHaveBeenCalledWith("user-1", {
      language: "English",
      limit: "3",
    });
  });

  it("serves a cached summary without querying the sections", async () => {
    const mocks = build();
    const cached = { user: { id: "user-1" }, tags: [], meta: { language: "English" } };
    mocks.cache.get.mockResolvedValue(cached);

    const result = await mocks.service.get("user-1", "English");

    expect(result).toBe(cached);
    expect(mocks.cache.get).toHaveBeenCalledWith("user-1", "english");
    expect(mocks.userService.getPublicProfile).not.toHaveBeenCalled();
  });

  it("stores the summary under the requested language", async () => {
    const mocks = build();

    await mocks.service.get("user-1", "English");

    expect(mocks.cache.set).toHaveBeenCalledWith(
      "user-1",
      "english",
      expect.objectContaining({ user: { id: "user-1" } }),
    );
  });

  it("reports the language resolved by the sections", async () => {
    const mocks = build();

    const result = await mocks.service.get("user-1", undefined);

    expect(result.meta).toEqual({ language: "English" });
    expect(mocks.experienceService.list).toHaveBeenCalledWith("user-1", {
      language: undefined,
      sort: "start_date_desc",
    });
  });
});
