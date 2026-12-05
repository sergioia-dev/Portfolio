import type { Request, Response } from "express";
import type { PortfolioCache } from "../../../src/shared/cache/portfolio_cache";
import { invalidatePortfolioCache } from "../../../src/shared/cache/portfolio_cache_invalidation";

const build = () => {
  const cache = {
    get: jest.fn(),
    set: jest.fn(),
    invalidate: jest.fn().mockResolvedValue(undefined),
  };
  const handler = invalidatePortfolioCache(cache as unknown as PortfolioCache);

  const send = (
    method: string,
    url: string,
    statusCode = 200,
    userId: string | undefined = undefined,
  ) => {
    const finishes: (() => void)[] = [];
    const request = { method, originalUrl: url, userId } as unknown as Request;
    const response = {
      statusCode,
      on: jest.fn((event: string, callback: () => void) => {
        if (event === "finish") finishes.push(callback);
      }),
    } as unknown as Response;
    const next = jest.fn();

    handler(request, response, next);
    for (const finish of finishes) finish();

    return { next, cache };
  };

  return { send };
};

describe("invalidatePortfolioCache", () => {
  it("passes reads through untouched", () => {
    const { send } = build();
    const { next, cache } = send(
      "GET",
      "/users/6f1c9c1e-2b1f-4e2f-9d3c-6c6f5a9d0e11/portfolio?language=English",
    );

    expect(next).toHaveBeenCalled();
    expect(cache.invalidate).not.toHaveBeenCalled();
  });

  it("drops the cache of the path user after a successful write", () => {
    const { send } = build();
    const userId = "6f1c9c1e-2b1f-4e2f-9d3c-6c6f5a9d0e11";
    const { cache } = send("PUT", `/users/${userId}/tags/9a1b`, 204);

    expect(cache.invalidate).toHaveBeenCalledWith(userId);
  });

  it("resolves the authenticated user for /users/me writes", () => {
    const { send } = build();
    const { cache } = send("PATCH", "/users/me", 200, "user-1");

    expect(cache.invalidate).toHaveBeenCalledWith("user-1");
  });

  it("resolves the authenticated user for portfolio writes without a user path", () => {
    const { send } = build();
    const { cache } = send("PUT", "/portfolio/projects/order?language=en", 204, "user-1");

    expect(cache.invalidate).toHaveBeenCalledWith("user-1");
  });

  it("ignores failed writes, unknown paths and non uuid ids", () => {
    const { send } = build();

    expect(
      send("POST", "/users/6f1c9c1e-2b1f-4e2f-9d3c-6c6f5a9d0e11/tags", 400).cache.invalidate,
    ).not.toHaveBeenCalled();
    expect(
      send("PUT", "/auth/refreshSession", 200, "user-1").cache.invalidate,
    ).not.toHaveBeenCalled();
    expect(
      send("PUT", "/users/administration/users/1", 200, "user-1").cache.invalidate,
    ).not.toHaveBeenCalled();
    expect(send("PATCH", "/users/me", 200, undefined).cache.invalidate).not.toHaveBeenCalled();
  });
});
