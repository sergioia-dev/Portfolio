import { PassThrough } from "node:stream";
import type { Request, RequestHandler, Response } from "express";
import type MessageRepository from "../../../src/module/auth/repository/message.repository";
import UserController, { requireJson } from "../../../src/module/users/controller/user.controller";
import { invalidUsername, userNotFound } from "../../../src/module/users/errors/user.errors";
import { userRouter } from "../../../src/module/users/routes/user.routes";
import type UserService from "../../../src/module/users/service/user.service";
import type Jwt from "../../../src/shared/security/jwt/jwt";

const USER_ID = "2f1c9f2e-0c3b-4a1e-9a1e-3b1e3a1e3a1e";

const profile = {
  id: USER_ID,
  username: "john",
  email: null,
  provider: "LOCAL",
  role: "VISITOR",
  information: {
    image_url: "https://storage.googleapis.com/bucket/users/image.png",
    full_name: "John Doe",
    phone: null,
    country: null,
    github_url: null,
    gitlab_url: null,
    linkedin_url: null,
    business_email: "john@company.com",
  },
};

const createResponse = () => {
  const response = {
    status: jest.fn(),
    json: jest.fn(),
    send: jest.fn(),
    clearCookie: jest.fn(),
    cookie: jest.fn(),
  };
  response.status.mockReturnValue(response);
  return response;
};

const createService = () => ({
  getPublicProfile: jest.fn(),
  updateMe: jest.fn(),
  deleteMe: jest.fn(),
});

const createMessageRepository = () => ({ getMessage: jest.fn() });

const createUserLookup = () => ({ findById: jest.fn(async () => ({ isDeleted: false })) });

const buildController = () => {
  const service = createService();
  const messageRepository = createMessageRepository();
  const controller = new UserController(
    service as unknown as UserService,
    messageRepository as unknown as MessageRepository,
  );
  return { controller, service, messageRepository };
};

const call = async (
  handler: RequestHandler,
  request: Record<string, unknown>,
  response: ReturnType<typeof createResponse>,
) => {
  await handler(request as unknown as Request, response as unknown as Response, jest.fn());
};

const multipartRequest = (content: Buffer) => {
  const request = new PassThrough() as PassThrough & Record<string, unknown>;
  request.headers = {
    "content-type": "multipart/form-data; boundary=----portfolio",
    "content-length": String(content.length),
  };
  request.query = {};
  request.is = () => "multipart/form-data";
  request.push(content);
  request.push(null);
  return request;
};

const multipartBody = (parts: Array<{ name: string; value: string }>, file?: Buffer) => {
  const chunks: Buffer[] = [];
  for (const part of parts) {
    chunks.push(
      Buffer.from(
        `------portfolio\r\nContent-Disposition: form-data; name="${part.name}"\r\n\r\n${part.value}\r\n`,
      ),
    );
  }
  if (file) {
    chunks.push(
      Buffer.from(
        '------portfolio\r\nContent-Disposition: form-data; name="image"; filename="profile.png"\r\nContent-Type: image/png\r\n\r\n',
      ),
    );
    chunks.push(file);
    chunks.push(Buffer.from("\r\n"));
  }
  chunks.push(Buffer.from("------portfolio--\r\n"));
  return Buffer.concat(chunks);
};

test("get returns the public profile by id", async () => {
  const { controller, service } = buildController();
  const response = createResponse();
  service.getPublicProfile.mockResolvedValue(profile);

  await call(controller.get, { params: { id: USER_ID }, query: {} }, response);

  expect(service.getPublicProfile).toHaveBeenCalledWith(USER_ID);
  expect(response.status).toHaveBeenCalledWith(200);
  expect(response.json).toHaveBeenCalledWith(profile);
});

test("getMe returns the authenticated user profile", async () => {
  const { controller, service } = buildController();
  const response = createResponse();
  service.getPublicProfile.mockResolvedValue(profile);

  await call(controller.getMe, { userId: USER_ID, query: {} }, response);

  expect(service.getPublicProfile).toHaveBeenCalledWith(USER_ID);
  expect(response.status).toHaveBeenCalledWith(200);
  expect(response.json).toHaveBeenCalledWith(profile);
});

test("getMe rejects a request without an authenticated user", async () => {
  const { controller, service } = buildController();
  const response = createResponse();

  await call(controller.getMe, { query: {} }, response);

  expect(service.getPublicProfile).not.toHaveBeenCalled();
  expect(response.status).toHaveBeenCalledWith(401);
});

test("get reports a missing profile with 404", async () => {
  const { controller, service, messageRepository } = buildController();
  const response = createResponse();
  service.getPublicProfile.mockRejectedValue(userNotFound());
  messageRepository.getMessage.mockResolvedValue("User not found.");

  await call(controller.get, { params: { id: USER_ID }, query: {} }, response);

  expect(response.status).toHaveBeenCalledWith(404);
  expect(response.json).toHaveBeenCalledWith({ code: "MSG-4", message: "User not found." });
});

test("update passes the body, image and remove_image flag to the service", async () => {
  const { controller, service } = buildController();
  const response = createResponse();
  const body = { username: "john-doe", remove_image: "true" };
  const file = { buffer: Buffer.from("image") };
  service.updateMe.mockResolvedValue(profile);

  await call(controller.update, { userId: USER_ID, body, file, query: {} }, response);

  expect(service.updateMe).toHaveBeenCalledWith(USER_ID, body, file, true);
  expect(response.cookie).toHaveBeenCalledWith("username", "john", {
    httpOnly: false,
    secure: true,
    sameSite: "none",
    partitioned: true,
    path: "/",
  });
  expect(response.status).toHaveBeenCalledWith(200);
  expect(response.json).toHaveBeenCalledWith(profile);
});

test("update defaults remove_image to false", async () => {
  const { controller, service } = buildController();
  const response = createResponse();
  service.updateMe.mockResolvedValue(profile);

  await call(controller.update, { userId: USER_ID, body: {}, query: {} }, response);

  expect(service.updateMe).toHaveBeenCalledWith(USER_ID, {}, undefined, false);
});

test("update rejects a request without an authenticated user", async () => {
  const { controller, service } = buildController();
  const response = createResponse();

  await call(controller.update, { body: {}, query: {} }, response);

  expect(service.updateMe).not.toHaveBeenCalled();
  expect(response.status).toHaveBeenCalledWith(401);
  expect(response.json).toHaveBeenCalledWith({ code: "UNAUTHORIZED", message: "Unauthorized" });
});

test("update reports a domain error with its status and code", async () => {
  const { controller, service, messageRepository } = buildController();
  const response = createResponse();
  service.updateMe.mockRejectedValue(invalidUsername());
  messageRepository.getMessage.mockResolvedValue("Invalid username.");

  await call(controller.update, { userId: USER_ID, query: { language: "en" } }, response);

  expect(messageRepository.getMessage).toHaveBeenCalledWith("INVALID_USERNAME", "en");
  expect(response.status).toHaveBeenCalledWith(400);
  expect(response.json).toHaveBeenCalledWith({
    code: "INVALID_USERNAME",
    message: "Invalid username.",
  });
});

test("update falls back to the error message without a translated one", async () => {
  const { service } = buildController();
  const response = createResponse();
  service.updateMe.mockRejectedValue(invalidUsername());
  const messageRepository = createMessageRepository();

  const localController = new UserController(
    service as unknown as UserService,
    messageRepository as unknown as MessageRepository,
  );
  await call(localController.update, { userId: USER_ID, query: {} }, response);

  expect(response.json).toHaveBeenCalledWith({
    code: "INVALID_USERNAME",
    message: invalidUsername().message,
  });
});

test("update responds 500 for unexpected errors", async () => {
  const { controller, service } = buildController();
  const response = createResponse();
  const consoleError = jest.spyOn(console, "error").mockImplementation(() => undefined);
  service.updateMe.mockRejectedValue(new Error("database down"));

  await call(controller.update, { userId: USER_ID, query: {} }, response);

  expect(consoleError).toHaveBeenCalled();
  expect(response.status).toHaveBeenCalledWith(500);
  expect(response.json).toHaveBeenCalledWith({
    code: "INTERNAL_SERVER_ERROR",
    message: "Internal Server Error",
  });
  consoleError.mockRestore();
});

test("remove soft-deletes the account, clears both cookies and responds 204", async () => {
  const { controller, service } = buildController();
  const response = createResponse();
  service.deleteMe.mockResolvedValue(undefined);

  await call(controller.remove, { userId: USER_ID }, response);

  expect(service.deleteMe).toHaveBeenCalledWith(USER_ID);
  expect(response.clearCookie).toHaveBeenCalledWith("accessToken", { path: "/" });
  expect(response.clearCookie).toHaveBeenCalledWith("refreshToken", { path: "/" });
  expect(response.status).toHaveBeenCalledWith(204);
  expect(response.send).toHaveBeenCalledWith();
  expect(response.json).not.toHaveBeenCalled();
});

test("remove rejects a request without an authenticated user", async () => {
  const { controller, service } = buildController();
  const response = createResponse();

  await call(controller.remove, { query: {} }, response);

  expect(service.deleteMe).not.toHaveBeenCalled();
  expect(response.status).toHaveBeenCalledWith(401);
});

test("parseMultipart rejects a non-multipart request with 415", async () => {
  const { controller } = buildController();
  const response = createResponse();
  const next = jest.fn();

  await controller.parseMultipart(
    { is: () => false, query: {} } as unknown as Request,
    response as unknown as Response,
    next,
  );

  expect(response.status).toHaveBeenCalledWith(415);
  expect(response.json).toHaveBeenCalledWith(
    expect.objectContaining({ code: "UNSUPPORTED_MEDIA_TYPE" }),
  );
  expect(next).not.toHaveBeenCalled();
});

test("parseMultipart reads the flat fields and the image", async () => {
  const { controller } = buildController();
  const response = createResponse();
  const next = jest.fn();
  const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const request = multipartRequest(
    multipartBody(
      [
        { name: "username", value: "john-doe" },
        { name: "remove_image", value: "true" },
      ],
      png,
    ),
  );

  await controller.parseMultipart(
    request as unknown as Request,
    response as unknown as Response,
    next,
  );

  await new Promise((resolve) => setTimeout(resolve, 20));

  expect(next).toHaveBeenCalledWith();
  expect((request as unknown as { body: { username: string } }).body.username).toBe("john-doe");
  expect((request as unknown as { file: { buffer: Buffer } }).file.buffer).toEqual(png);
});

test("parseMultipart rejects an oversized image with INVALID_IMAGE", async () => {
  const { controller } = buildController();
  const response = createResponse();
  const next = jest.fn();
  const request = multipartRequest(
    multipartBody([{ name: "username", value: "john" }], Buffer.alloc(5 * 1024 * 1024 + 1, 1)),
  );

  await controller.parseMultipart(
    request as unknown as Request,
    response as unknown as Response,
    next,
  );

  await new Promise((resolve) => setTimeout(resolve, 20));

  expect(response.status).toHaveBeenCalledWith(400);
  expect(response.json).toHaveBeenCalledWith(expect.objectContaining({ code: "INVALID_IMAGE" }));
  expect(next).not.toHaveBeenCalled();
});

test("requireJson accepts an application/json content type", async () => {
  const messageRepository = createMessageRepository();
  const middleware = requireJson(messageRepository as unknown as MessageRepository);
  const next = jest.fn();

  await middleware(
    { headers: { "content-type": "application/json; charset=utf-8" } } as unknown as Request,
    createResponse() as unknown as Response,
    next,
  );

  expect(next).toHaveBeenCalled();
});

test("requireJson rejects another content type with 415", async () => {
  const messageRepository = createMessageRepository();
  const middleware = requireJson(messageRepository as unknown as MessageRepository);
  const response = createResponse();
  const next = jest.fn();

  await middleware(
    { headers: { "content-type": "text/plain" }, query: {} } as unknown as Request,
    response as unknown as Response,
    next,
  );

  expect(next).not.toHaveBeenCalled();
  expect(response.status).toHaveBeenCalledWith(415);
  expect(response.json).toHaveBeenCalledWith(
    expect.objectContaining({ code: "UNSUPPORTED_MEDIA_TYPE" }),
  );
});

test("the router declares the public profile and authenticated account routes", () => {
  const { controller } = buildController();
  const router = userRouter(
    controller,
    {} as Jwt,
    createMessageRepository() as unknown as MessageRepository,
    createUserLookup(),
  );
  const stack = (
    router as unknown as {
      stack: { route?: { path: string; methods: Record<string, boolean> } }[];
    }
  ).stack;

  expect(
    stack
      .filter((layer) => layer.route)
      .map((layer) => `${Object.keys(layer.route?.methods ?? {})[0]} ${layer.route?.path}`),
  ).toEqual(["get /me", "get /:id", "patch /me", "delete /me"]);
});
