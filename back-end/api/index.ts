import "reflect-metadata";
import type { IncomingMessage, ServerResponse } from "node:http";
import adminSeeder from "../database/seeder/admin_seeder";
import exceptionSeeder from "../database/seeder/exception_seeder";
import functionalitySeeder from "../database/seeder/functionality_seeder";
import languageSeeder from "../database/seeder/language_seeder";
import providerSeeder from "../database/seeder/provider_seeder";
import roleSeeder from "../database/seeder/role_seeder";
import dataSource from "../src/shared/database/data-source";

const SEEDERS = [
  providerSeeder,
  functionalitySeeder,
  roleSeeder,
  languageSeeder,
  exceptionSeeder,
  adminSeeder,
];

let ready: Promise<void> | null = null;

const prepare = async () => {
  if (!dataSource.isInitialized) await dataSource.initialize();
  await dataSource.runMigrations();
  for (const seeder of SEEDERS) await seeder(dataSource);
};

export default async function handler(request: IncomingMessage, response: ServerResponse) {
  try {
    ready ??= prepare().catch((error) => {
      ready = null;
      throw error;
    });
    await ready;
  } catch (error) {
    console.error("!!! Error preparing database :\n", error);
    response.statusCode = 500;
    response.setHeader("Content-Type", "application/json");
    response.end(JSON.stringify({ code: "DATABASE_UNAVAILABLE", message: "Database unavailable" }));
    return;
  }

  const app = (await import("../src/app")).default;
  app(request as Parameters<typeof app>[0], response as Parameters<typeof app>[1]);
}
