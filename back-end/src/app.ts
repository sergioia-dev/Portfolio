import cookieParser from "cookie-parser";
import cors from "cors";
import express from "express";
import helmet from "helmet";
import AdministrationController from "./module/administration/controller/administration.controller";
import AdministrationRepository from "./module/administration/repository/administration.repository";
import { administrationRouter } from "./module/administration/routes/administration.routes";
import AdministrationService from "./module/administration/service/administration.service";
import ArticleController from "./module/articles/controller/article.controller";
import CommentController from "./module/articles/controller/comment.controller";
import ArticleRepository from "./module/articles/repository/article.repository";
import CommentRepository from "./module/articles/repository/comment.repository";
import { articleRouter } from "./module/articles/routes/article.routes";
import { commentRouter } from "./module/articles/routes/comment.routes";
import ArticleService from "./module/articles/service/article.service";
import CommentService from "./module/articles/service/comment.service";
import AuthController from "./module/auth/controller/auth.controller";
import OAuthController from "./module/auth/controller/oauth.controller";
import AuthRepository from "./module/auth/repository/auth.repository";
import MessageRepository from "./module/auth/repository/message.repository";
import { authRouter } from "./module/auth/routes/auth.routes";
import AuthService, { BcryptPasswordHasher } from "./module/auth/service/auth.service";
import GithubOAuthProvider from "./module/auth/util/github_oauth_provider";
import GoogleOAuthProvider from "./module/auth/util/google_oauth_provider";
import CertificationController from "./module/portfolio/certifications/controller/certification.controller";
import CertificationRepository from "./module/portfolio/certifications/repository/certification.repository";
import { certificationRouter } from "./module/portfolio/certifications/routes/certification.routes";
import CertificationService from "./module/portfolio/certifications/service/certification.service";
import ContributionController from "./module/portfolio/contributions/controller/contribution.controller";
import ContributionRepository from "./module/portfolio/contributions/repository/contribution.repository";
import { contributionRouter } from "./module/portfolio/contributions/routes/contribution.routes";
import ContributionService from "./module/portfolio/contributions/service/contribution.service";
import ExperienceController from "./module/portfolio/experiences/controller/experience.controller";
import ExperienceRepository from "./module/portfolio/experiences/repository/experience.repository";
import { experienceRouter } from "./module/portfolio/experiences/routes/experience.routes";
import ExperienceService from "./module/portfolio/experiences/service/experience.service";
import ProjectController from "./module/portfolio/projects/controller/project.controller";
import ProjectRepository from "./module/portfolio/projects/repository/project.repository";
import { projectRouter } from "./module/portfolio/projects/routes/project.routes";
import ProjectService from "./module/portfolio/projects/service/project.service";
import SummaryController from "./module/portfolio/summary/controller/summary.controller";
import { summaryRouter } from "./module/portfolio/summary/routes/summary.routes";
import SummaryService from "./module/portfolio/summary/service/summary.service";
import TagController from "./module/portfolio/tags/controller/tag.controller";
import TagRepository from "./module/portfolio/tags/repository/tag.repository";
import { tagRouter } from "./module/portfolio/tags/routes/tag.routes";
import TagService from "./module/portfolio/tags/service/tag.service";
import UserController from "./module/users/controller/user.controller";
import UserRepository from "./module/users/repository/user.repository";
import { userRouter } from "./module/users/routes/user.routes";
import UserService from "./module/users/service/user.service";
import { createPortfolioCache } from "./shared/cache/portfolio_cache";
import { invalidatePortfolioCache } from "./shared/cache/portfolio_cache_invalidation";
import dataSource from "./shared/database/data-source";
import environment from "./shared/security/configuration/environment";
import Jwt from "./shared/security/jwt/jwt";
import { requestLimiter, speedLimiter } from "./shared/security/rate-limiting/limiter";

const app = express();
app.set("trust proxy", 1);
const jwt = new Jwt();
const messageRepository = new MessageRepository(dataSource);
const userRepository = new UserRepository(dataSource);
const authService = new AuthService(
  new AuthRepository(dataSource),
  jwt,
  new BcryptPasswordHasher(),
);
const authController = new AuthController(authService, messageRepository);
const oauthController = new OAuthController(
  authService,
  {
    github: new GithubOAuthProvider({
      clientId: environment.GITHUB_CLIENT_ID,
      clientSecret: environment.GITHUB_CLIENT_SECRET,
      callbackUrl: environment.GITHUB_CALLBACK_URL,
    }),
    google: new GoogleOAuthProvider({
      clientId: environment.GOOGLE_CLIENT_ID,
      clientSecret: environment.GOOGLE_CLIENT_SECRET,
      callbackUrl: environment.GOOGLE_CALLBACK_URL,
    }),
  },
  environment.FRONTEND_URL ?? environment.ALLOWED_ORIGINS[0],
);
const userService = new UserService(userRepository, dataSource, new BcryptPasswordHasher());
const experienceService = new ExperienceService(new ExperienceRepository(dataSource));
const tagService = new TagService(new TagRepository(dataSource));
const certificationService = new CertificationService(new CertificationRepository(dataSource));
const projectService = new ProjectService(new ProjectRepository(dataSource));
const contributionService = new ContributionService(new ContributionRepository(dataSource));
const articleService = new ArticleService(new ArticleRepository(dataSource));
const portfolioCache = createPortfolioCache(dataSource);
const experienceController = new ExperienceController(experienceService, messageRepository);
const tagController = new TagController(tagService, messageRepository);
const certificationController = new CertificationController(
  certificationService,
  messageRepository,
);
const projectController = new ProjectController(projectService, messageRepository);
const contributionController = new ContributionController(contributionService, messageRepository);
const userController = new UserController(userService, messageRepository);
const summaryController = new SummaryController(
  new SummaryService(
    userService,
    tagService,
    experienceService,
    projectService,
    contributionService,
    certificationService,
    articleService,
    portfolioCache,
  ),
  messageRepository,
);
const administrationController = new AdministrationController(
  new AdministrationService(new AdministrationRepository(dataSource)),
  messageRepository,
);
const articleController = new ArticleController(articleService, messageRepository);
const commentController = new CommentController(
  new CommentService(new CommentRepository(dataSource)),
  messageRepository,
);

app.use(
  cors({
    origin: environment.ALLOWED_ORIGINS,
    methods: ["GET", "POST", "PATCH", "PUT", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
    credentials: true,
  }),
);
app.use((request, response, next) => {
  const safe = ["GET", "HEAD", "OPTIONS"].includes(request.method);
  const origin = request.headers.origin;
  if (!safe && origin && !environment.ALLOWED_ORIGINS.includes(origin)) {
    response.status(403).json({ code: "FORBIDDEN", message: "Origin not allowed" });
    return;
  }
  next();
});
app.use(helmet());
app.use(cookieParser());
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(speedLimiter);
app.use(requestLimiter);
app.use(invalidatePortfolioCache(portfolioCache));
app.use("/auth", authRouter(authController, oauthController));
app.use(
  "/users/administration",
  administrationRouter(administrationController, jwt, messageRepository, userRepository),
);
app.use("/users", userRouter(userController, jwt, messageRepository, userRepository));
app.use(summaryRouter(summaryController));
app.use(experienceRouter(experienceController, jwt, messageRepository, userRepository));
app.use(tagRouter(tagController, jwt, messageRepository, userRepository));
app.use(certificationRouter(certificationController, jwt, messageRepository, userRepository));
app.use(projectRouter(projectController, jwt, messageRepository, userRepository));
app.use(contributionRouter(contributionController, jwt, messageRepository, userRepository));
app.use(articleRouter(articleController, jwt, messageRepository, userRepository));
app.use(commentRouter(commentController, jwt, messageRepository, userRepository));

export default app;
