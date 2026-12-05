import type { Request, RequestHandler, Response } from "express";
import type { AuthenticatedRequest } from "../../module/auth/controller/auth.controller";
import type { PortfolioCache } from "./portfolio_cache";

const WRITE_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"]);
const USER_PATH = /^\/users\/([^/?]+)/;
const PORTFOLIO_PATH = /^\/portfolio\//;
const UUID_PATH = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const resolveUserId = (request: Request): string | null => {
  const match = request.originalUrl.match(USER_PATH);

  if (!match) {
    return PORTFOLIO_PATH.test(request.originalUrl)
      ? ((request as AuthenticatedRequest).userId ?? null)
      : null;
  }

  if (match[1] === "me") {
    return (request as AuthenticatedRequest).userId ?? null;
  }

  return UUID_PATH.test(match[1]) ? match[1] : null;
};

export const invalidatePortfolioCache = (cache: PortfolioCache): RequestHandler => {
  return (request: Request, response: Response, next): void => {
    if (!WRITE_METHODS.has(request.method)) {
      next();
      return;
    }

    response.on("finish", () => {
      const userId = resolveUserId(request);

      if (response.statusCode >= 400 || !userId) {
        return;
      }

      void cache.invalidate(userId);
    });

    next();
  };
};
