import type { PortfolioCache } from "../../../../shared/cache/portfolio_cache";
import { portfolioCacheLanguage } from "../../../../shared/cache/portfolio_cache";
import type Tag from "../../../../shared/database/tag/tag.entity";
import type ArticleService from "../../../articles/service/article.service";
import type { ArticleSummaryResponse } from "../../../articles/service/article.service";
import type UserService from "../../../users/service/user.service";
import type { UserProfileResponse } from "../../../users/service/user.service";
import type CertificationService from "../../certifications/service/certification.service";
import type { CertificationResponse } from "../../certifications/service/certification.service";
import type ContributionService from "../../contributions/service/contribution.service";
import type { ContributionResponse } from "../../contributions/service/contribution.service";
import type ExperienceService from "../../experiences/service/experience.service";
import type { ExperienceResponse } from "../../experiences/service/experience.service";
import type ProjectService from "../../projects/service/project.service";
import type { ProjectResponse } from "../../projects/service/project.service";
import type TagService from "../../tags/service/tag.service";
export interface PortfolioSummary {
  user: UserProfileResponse;
  tags: Tag[];
  experiences: ExperienceResponse[];
  projects: ProjectResponse[];
  contributions: ContributionResponse[];
  certifications: CertificationResponse[];
  articles: ArticleSummaryResponse[];
  meta: { language: string };
}

class SummaryService {
  constructor(
    private readonly userService: UserService,
    private readonly tagService: TagService,
    private readonly experienceService: ExperienceService,
    private readonly projectService: ProjectService,
    private readonly contributionService: ContributionService,
    private readonly certificationService: CertificationService,
    private readonly articleService: ArticleService,
    private readonly cache: PortfolioCache,
  ) {}

  async get(userId: string, language: string | undefined): Promise<PortfolioSummary> {
    const key = portfolioCacheLanguage(language);
    const cached = await this.cache.get(userId, key);

    if (cached) {
      return cached;
    }
    const query = { language };
    const [user, tags, experiences, projects, contributions, certifications, articles] =
      await Promise.all([
        this.userService.getPublicProfile(userId),
        this.tagService.list(userId, { filterable: "true", image: "true", docs: "true" }),
        this.experienceService.list(userId, { ...query, sort: "start_date_desc" }),
        this.projectService.list(userId, { ...query, sort: "order_asc" }),
        this.contributionService.list(userId, { ...query, sort: "title_asc" }),
        this.certificationService.list(userId, query),
        this.articleService.list(userId, { ...query, limit: "3" }),
      ]);

    const result = {
      user,
      tags: tags.items,
      experiences: experiences.items,
      projects: projects.items,
      contributions: contributions.items,
      certifications: certifications.items,
      articles: articles.items,
      meta: { language: experiences.meta.language },
    };

    await this.cache.set(userId, key, result);

    return result;
  }
}

export default SummaryService;
