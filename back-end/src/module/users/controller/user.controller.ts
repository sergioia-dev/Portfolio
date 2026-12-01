import type { Request, RequestHandler, Response } from "express";
import multer from "multer";
import {
  type AuthenticatedRequest,
  PERMISSIONS_COOKIE,
  SESSION_CLEAR_OPTIONS,
  SESSION_COOKIE_OPTIONS,
  USERNAME_COOKIE,
} from "../../auth/controller/auth.controller";
import type MessageRepository from "../../auth/repository/message.repository";
import { invalidImage, UserError, unauthorized, unsupportedMediaType } from "../errors/user.errors";
import type UserService from "../service/user.service";

type SendError = (
  error: unknown,
  language: string | undefined,
  response: Response,
) => Promise<void>;

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_IMAGE_BYTES },
}).single("image");

const readLanguage = (request: Request): string | undefined => {
  const language = request.query.language;
  if (Array.isArray(language)) return typeof language[0] === "string" ? language[0] : undefined;
  return typeof language === "string" ? language : undefined;
};

const readRemoveImage = (request: Request): boolean =>
  (request.body as Record<string, unknown> | undefined)?.remove_image === "true";

const createSendError =
  (messageRepository: MessageRepository): SendError =>
  async (error, language, response) => {
    if (error instanceof UserError) {
      const message = (await messageRepository.getMessage(error.code, language)) ?? error.message;
      response.status(error.httpStatus).json({ code: error.code, message });
      return;
    }
    console.error("!!! Error user controller :\n", error);
    response.status(500).json({ code: "INTERNAL_SERVER_ERROR", message: "Internal Server Error" });
  };

const requireUserId = (request: Request): string => {
  const userId = (request as AuthenticatedRequest).userId;
  if (!userId) throw unauthorized();
  return userId;
};

export const requireJson = (messageRepository: MessageRepository): RequestHandler => {
  const sendError = createSendError(messageRepository);
  return async (request, response, next) => {
    if (/^application\/json(\s*;.*)?$/i.test(request.headers["content-type"] ?? "")) {
      next();
      return;
    }
    await sendError(unsupportedMediaType(), readLanguage(request), response);
  };
};

export default class UserController {
  private readonly sendError: SendError;

  constructor(
    private readonly service: UserService,
    messageRepository: MessageRepository,
  ) {
    this.sendError = createSendError(messageRepository);
  }

  parseMultipart: RequestHandler = (request, response, next) => {
    if (!request.is("multipart/form-data")) {
      void this.sendError(unsupportedMediaType(), readLanguage(request), response);
      return;
    }
    upload(request, response, (error) => {
      if (error) {
        void this.sendError(invalidImage(), readLanguage(request), response);
        return;
      }
      next();
    });
  };

  get: RequestHandler = async (request, response) => {
    try {
      const profile = await this.service.getPublicProfile(request.params.id);
      response.status(200).json(profile);
    } catch (error) {
      await this.sendError(error, readLanguage(request), response);
    }
  };

  getMe: RequestHandler = async (request, response) => {
    try {
      const profile = await this.service.getPublicProfile(requireUserId(request));
      response.status(200).json(profile);
    } catch (error) {
      await this.sendError(error, readLanguage(request), response);
    }
  };

  update: RequestHandler = async (request, response) => {
    try {
      const profile = await this.service.updateMe(
        requireUserId(request),
        request.body,
        request.file,
        readRemoveImage(request),
      );
      response.cookie(USERNAME_COOKIE, profile.username ?? "", SESSION_COOKIE_OPTIONS);
      response.status(200).json(profile);
    } catch (error) {
      await this.sendError(error, readLanguage(request), response);
    }
  };

  remove: RequestHandler = async (request, response) => {
    try {
      await this.service.deleteMe(requireUserId(request));
      response.clearCookie("accessToken", { path: "/" });
      response.clearCookie("refreshToken", { path: "/" });
      response.clearCookie(PERMISSIONS_COOKIE, SESSION_CLEAR_OPTIONS);
      response.clearCookie(USERNAME_COOKIE, SESSION_CLEAR_OPTIONS);
      response.status(204).send();
    } catch (error) {
      await this.sendError(error, readLanguage(request), response);
    }
  };
}
