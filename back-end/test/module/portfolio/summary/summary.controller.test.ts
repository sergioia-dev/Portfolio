import type { NextFunction, Request, RequestHandler, Response } from "express";
import type MessageRepository from "../../../../src/module/auth/repository/message.repository";
import SummaryController from "../../../../src/module/portfolio/summary/controller/summary.controller";
import type SummaryService from "../../../../src/module/portfolio/summary/service/summary.service";

const createResponse = () => {
  const response = {
    status: jest.fn(),
    json: jest.fn(),
    set: jest.fn(),
  };
  response.status.mockReturnValue(response);
  return response;
};

const createService = () => ({ get: jest.fn() });

const buildController = () => {
  const service = createService();
  const messageRepository = { getMessage: jest.fn() };
  const controller = new SummaryController(
    service as unknown as SummaryService,
    messageRepository as unknown as MessageRepository,
  );
  return { controller, service, messageRepository };
};

const call = async (
  handler: RequestHandler,
  request: Record<string, unknown>,
  response: ReturnType<typeof createResponse>,
) => {
  await handler(
    request as unknown as Request,
    response as unknown as Response,
    jest.fn() as NextFunction,
  );
};

const summary = {
  user: { id: "user-id", name: "Sergio" },
  tags: [{ id: "tag-id", name: "React", filterable: true, imageUrl: null, docsUrl: null }],
  experiences: [{ id: "experience-id" }],
  projects: [{ id: "project-id" }],
  contributions: [{ id: "contribution-id" }],
  certifications: [
    { id: "certification-id", documentUrl: "https://storage/file.pdf", translation: {} },
  ],
  articles: [
    {
      id: "article-id",
      imageUrl: null,
      tags: [],
      translation: {
        language: "English",
        title: "Title",
        description: "Description",
        updatedAt: "2026-01-01",
      },
    },
  ],
  meta: { language: "English" },
};

describe("summary controller", () => {
  it("answers the whole portfolio in one payload", async () => {
    const { controller, service } = buildController();
    service.get.mockResolvedValue(summary);
    const response = createResponse();

    await call(
      controller.get,
      { params: { userId: "user-id" }, query: { language: "en" } },
      response,
    );

    expect(service.get).toHaveBeenCalledWith("user-id", "en");
    expect(response.set).toHaveBeenCalledWith("Cache-Control", "public, max-age=60");
    expect(response.status).toHaveBeenCalledWith(200);
    expect(response.json).toHaveBeenCalledWith({
      user: summary.user,
      tags: [{ id: "tag-id", name: "React", filterable: true, image_url: null, docs_url: null }],
      experiences: summary.experiences,
      projects: summary.projects,
      contributions: summary.contributions,
      certifications: [
        { id: "certification-id", document_url: "https://storage/file.pdf", translation: {} },
      ],
      articles: [
        {
          id: "article-id",
          image_url: null,
          tags: [],
          translation: {
            language: "English",
            title: "Title",
            description: "Description",
            updated_at: "2026-01-01",
          },
        },
      ],
      meta: { language: "English" },
    });
  });

  it("forwards errors raised by the sections", async () => {
    const { controller, service, messageRepository } = buildController();
    service.get.mockRejectedValue({
      code: "MSG-6",
      httpStatus: 400,
      message: "Language not found",
    });
    messageRepository.getMessage.mockResolvedValue("Idioma no encontrado");
    const response = createResponse();

    await call(
      controller.get,
      { params: { userId: "user-id" }, query: { language: "xx" } },
      response,
    );

    expect(response.status).toHaveBeenCalledWith(400);
    expect(response.json).toHaveBeenCalledWith({ code: "MSG-6", message: "Idioma no encontrado" });
  });

  it("answers 500 for unexpected errors", async () => {
    const { controller, service } = buildController();
    const error = new Error("boom");
    service.get.mockRejectedValue(error);
    const consoleError = jest.spyOn(console, "error").mockImplementation(() => undefined);
    const response = createResponse();

    await call(controller.get, { params: { userId: "user-id" }, query: {} }, response);

    expect(response.status).toHaveBeenCalledWith(500);
    expect(response.json).toHaveBeenCalledWith({
      code: "INTERNAL_SERVER_ERROR",
      message: "Internal Server Error",
    });
    consoleError.mockRestore();
  });
});
