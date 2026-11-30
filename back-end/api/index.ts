import "reflect-metadata";
import "pg";
import type { IncomingMessage, ServerResponse } from "node:http";
import adminSeeder from "../database/seeder/admin_seeder";
import exceptionSeeder from "../database/seeder/exception_seeder";
import functionalitySeeder from "../database/seeder/functionality_seeder";
import languageSeeder from "../database/seeder/language_seeder";
import providerSeeder from "../database/seeder/provider_seeder";
import roleSeeder from "../database/seeder/role_seeder";

type App = typeof import("../src/app")["default"];
type DataSource = typeof import("../src/shared/database/data-source")["default"];

const SEEDERS = [
  providerSeeder,
  functionalitySeeder,
  roleSeeder,
  languageSeeder,
  exceptionSeeder,
  adminSeeder,
];

let ready: Promise<void> | null = null;
let appPromise: Promise<App> | null = null;

const fail = (response: ServerResponse, code: string, error: unknown) => {
  console.error(`!!! ${code} :\n`, error);
  response.statusCode = 500;
  response.setHeader("Content-Type", "application/json");
  response.end(JSON.stringify({ code, message: `${error}` }));
};

const prepare = async () => {
  const dataSource: DataSource = (await import("../src/shared/database/data-source")).default;
  if (!dataSource.isInitialized) await dataSource.initialize();
  await dataSource.runMigrations();
  for (const seeder of SEEDERS) await seeder(dataSource);
};

const loadApp = async () => {
  appPromise ??= import("../src/app").then((module) => module.default);
  return await appPromise;
};

export default async function handler(request: IncomingMessage, response: ServerResponse) {
  try {
    ready ??= prepare().catch((error) => {
      ready = null;
      throw error;
    });
    await ready;
  } catch (error) {
    fail(response, "DATABASE_UNAVAILABLE", error);
    return;
  }

  let app: App;
  try {
    app = await loadApp();
  } catch (error) {
    appPromise = null;
    fail(response, "BOOTSTRAP_FAILED", error);
    return;
  }

  if ((request.url ?? "/") === "/") {
    response.statusCode = 200;
    response.setHeader("Content-Type", "application/json");
    response.end(JSON.stringify({ status: "ok" }));
    return;
  }

  app(request as Parameters<typeof app>[0], response as Parameters<typeof app>[1]);
}
