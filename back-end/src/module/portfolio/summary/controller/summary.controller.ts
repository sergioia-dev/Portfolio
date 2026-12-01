import type { Request, RequestHandler, Response } from "express";
import { serializeSummary } from "../../../articles/controller/article.controller";
import type MessageRepository from "../../../auth/repository/message.repository";
import { serialize as serializeCertification } from "../../certifications/controller/certification.controller";
import { serialize as serializeTag } from "../../tags/controller/tag.controller";
import type SummaryService from "../service/summary.service";

type SendError = (
  error: unknown,
  language: string | undefined,
  response: Response,
) => Promise<void>;

const readLanguage = (request: Request): string | undefined => {
  const language = request.query.language;
  if (Array.isArray(language)) return typeof language[0] === "string" ? language[0] : undefined;
  return typeof language === "string" ? language : undefined;
};

const createSendError =
  (messageRepository: MessageRepository): SendError =>
  async (error, language, response) => {
    const known = error as { code?: unknown; httpStatus?: unknown; message?: unknown };
    if (typeof known.code === "string" && typeof known.httpStatus === "number") {
      const fallback = typeof known.message === "string" ? known.message : "Unknown error";
      const message = (await messageRepository.getMessage(known.code, language)) ?? fallback;
      response.status(known.httpStatus).json({ code: known.code, message });
      return;
    }
    console.error("!!! Error summary controller :\n", error);
    response.status(500).json({ code: "INTERNAL_SERVER_ERROR", message: "Internal Server Error" });
  };

class SummaryController {
  private readonly sendError: SendError;

  constructor(
    private readonly service: SummaryService,
    messageRepository: MessageRepository,
  ) {
    this.sendError = createSendError(messageRepository);
  }

  get: RequestHandler = async (request, response) => {
    const language = readLanguage(request);
    try {
      const summary = await this.service.get(request.params.userId, language);
      response.set("Cache-Control", "public, max-age=60");
      response.status(200).json({
        user: summary.user,
        tags: summary.tags.map(serializeTag),
        experiences: summary.experiences,
        projects: summary.projects,
        contributions: summary.contributions,
        certifications: summary.certifications.map(serializeCertification),
        articles: summary.articles.map(serializeSummary),
        meta: summary.meta,
      });
    } catch (error) {
      await this.sendError(error, language, response);
    }
  };
}

export default SummaryController;
