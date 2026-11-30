import "reflect-metadata";
import dataSource from "../../src/shared/database/data-source";
import adminSeeder from "./admin_seeder";
import exceptionSeeder from "./exception_seeder";
import functionalitySeeder from "./functionality_seeder";
import languageSeeder from "./language_seeder";
import providerSeeder from "./provider_seeder";
import roleSeeder from "./role_seeder";

dataSource
  .initialize()
  .then(async () => {
    await providerSeeder(dataSource);
    await functionalitySeeder(dataSource);
    await roleSeeder(dataSource);
    await languageSeeder(dataSource);
    await exceptionSeeder(dataSource);
    await adminSeeder(dataSource);
    await dataSource.destroy();
    console.log("Seeds applied");
  })
  .catch((error) => {
    console.error("!!! Error running seeds :\n", error);
    process.exit(1);
  });
