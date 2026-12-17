import "reflect-metadata";
import { DataSource } from "typeorm";
import environment from "../security/configuration/environment";
import Article from "./article/article.entity";
import ArticleTranslation from "./article/article_translation.entity";
import Comment from "./article/comment.entity";
import PortfolioCacheEntity from "./cache/portfolio_cache.entity";
import Certification from "./certification/certification.entity";
import CertificationTranslation from "./certification/certification_translation.entity";
import Contribution from "./contribution/contribution.entity";
import ContributionTranslation from "./contribution/contribution_translation.entity";
import Exception from "./exception/exception.entity";
import ExceptionId from "./exception/exception_id.entity";
import Experience from "./experience/experience.entity";
import ExperienceTranslation from "./experience/experience_translation.entity";
import Language from "./language/language.entity";
import { CreateAuthSchema1794595930736 } from "./migrations/1794595930736-CreateAuthSchema";
import { CreateUserInformation1794679751274 } from "./migrations/1794679751274-CreateUserInformation";
import { CreateExperienceSchema1794690874998 } from "./migrations/1794690874998-CreateExperienceSchema";
import { CreateTagSchema1794800000000 } from "./migrations/1794800000000-CreateTagSchema";
import { CreateCertificationSchema1794900000000 } from "./migrations/1794900000000-CreateCertificationSchema";
import { CreateProjectSchema1795000000000 } from "./migrations/1795000000000-CreateProjectSchema";
import { RemoveExperienceProjectTimestampsAndSoftDelete1795100000000 } from "./migrations/1795100000000-RemoveExperienceProjectTimestampsAndSoftDelete";
import { CreateContributionSchema1795200000000 } from "./migrations/1795200000000-CreateContributionSchema";
import { UsersSoftDeleteSchema1795300000000 } from "./migrations/1795300000000-UsersSoftDeleteSchema";
import { CreateArticleSchema1795400000000 } from "./migrations/1795400000000-CreateArticleSchema";
import { AddUserInformationImageUrl1795500000000 } from "./migrations/1795500000000-AddUserInformationImageUrl";
import { AddUserInformationDailyDevUrl1795600000000 } from "./migrations/1795600000000-AddUserInformationDailyDevUrl";
import { AddTagDocsUrl1795700000000 } from "./migrations/1795700000000-AddTagDocsUrl";
import { AddTagOrder1795800000000 } from "./migrations/1795800000000-AddTagOrder";
import { AddExperienceImageAndOrder1795900000000 } from "./migrations/1795900000000-AddExperienceImageAndOrder";
import { CreateExperienceTagSchema1796000000000 } from "./migrations/1796000000000-CreateExperienceTagSchema";
import { AddProjectOrder1796100000000 } from "./migrations/1796100000000-AddProjectOrder";
import { AddArticleImageUrl1796200000000 } from "./migrations/1796200000000-AddArticleImageUrl";
import { AddCertificationTranslations1796300000000 } from "./migrations/1796300000000-AddCertificationTranslations";
import { CreatePortfolioCache1796400000000 } from "./migrations/1796400000000-CreatePortfolioCache";
import { CreateArticleTree1796500000000 } from "./migrations/1796500000000-CreateArticleTree";
import { AddOAuthAuth1796600000000 } from "./migrations/1796600000000-AddOAuthAuth";
import Project from "./project/project.entity";
import ProjectTranslation from "./project/project_translation.entity";
import Tag from "./tag/tag.entity";
import Functionality from "./user/functionality.entity";
import Provider from "./user/provider.entity";
import Role from "./user/role.entity";
import User from "./user/user.entity";
import UserInformation from "./user/user_information.entity";

const ENTITIES = [
  Article,
  ArticleTranslation,
  Comment,
  Certification,
  CertificationTranslation,
  Contribution,
  ContributionTranslation,
  Exception,
  ExceptionId,
  Experience,
  ExperienceTranslation,
  Language,
  Project,
  ProjectTranslation,
  Tag,
  Functionality,
  Provider,
  Role,
  User,
  UserInformation,
  PortfolioCacheEntity,
];

const MIGRATIONS = [
  CreateAuthSchema1794595930736,
  CreateUserInformation1794679751274,
  CreateExperienceSchema1794690874998,
  CreateTagSchema1794800000000,
  CreateCertificationSchema1794900000000,
  CreateProjectSchema1795000000000,
  RemoveExperienceProjectTimestampsAndSoftDelete1795100000000,
  CreateContributionSchema1795200000000,
  UsersSoftDeleteSchema1795300000000,
  CreateArticleSchema1795400000000,
  AddUserInformationImageUrl1795500000000,
  AddUserInformationDailyDevUrl1795600000000,
  AddTagDocsUrl1795700000000,
  AddTagOrder1795800000000,
  AddExperienceImageAndOrder1795900000000,
  CreateExperienceTagSchema1796000000000,
  AddProjectOrder1796100000000,
  AddArticleImageUrl1796200000000,
  AddCertificationTranslations1796300000000,
  CreatePortfolioCache1796400000000,
  CreateArticleTree1796500000000,
  AddOAuthAuth1796600000000,
];

const dataSource = new DataSource({
  type: "postgres",
  url: environment.DATABASE_URL as string,
  entities: ENTITIES,
  migrations: MIGRATIONS,
  synchronize: false,
});

export default dataSource;
