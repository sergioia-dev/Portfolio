import { randomUUID } from "node:crypto";
import type { DataSource } from "typeorm";
import Functionality from "../../src/shared/database/user/functionality.entity";
import Role from "../../src/shared/database/user/role.entity";

const ROLES = [
  { name: "VISITOR", description: "Visitor role" },
  { name: "OWNER", description: "Owner role with portfolio management features" },
  { name: "ADMIN", description: "Administrator role with user administration features" },
  { name: "WRITER", description: "Writer role with article management features" },
];

const ROLE_FUNCTIONALITIES: Record<string, string[] | "ALL"> = {
  VISITOR: ["VISITOR"],
  OWNER: ["PORTFOLIO_CREATE", "PORTFOLIO_UPDATE", "PORTFOLIO_DELETE"],
  ADMIN: "ALL",
  WRITER: ["ARTICLE_CREATE", "ARTICLE_UPDATE", "ARTICLE_DELETE"],
};

const seedRoles = async (dataSource: DataSource) => {
  const repository = dataSource.getRepository(Role);
  const existing = await repository.find({ select: { name: true } });
  const names = new Set(existing.map((role) => role.name));

  const missing = ROLES.filter((role) => !names.has(role.name)).map((role) =>
    repository.create({ id: randomUUID(), ...role }),
  );

  if (missing.length > 0) await repository.save(missing);

  const allFunctionalities = await dataSource.getRepository(Functionality).find();

  for (const [roleName, featureNames] of Object.entries(ROLE_FUNCTIONALITIES)) {
    const role = await repository.findOne({
      where: { name: roleName },
      relations: { functionalities: true },
    });
    const functionalities =
      featureNames === "ALL"
        ? allFunctionalities
        : allFunctionalities.filter((functionality) => featureNames.includes(functionality.name));
    if (
      !role ||
      functionalities.length !==
        (featureNames === "ALL" ? allFunctionalities.length : featureNames.length)
    ) {
      throw new Error("The functionality seeder must run before the roles seeder");
    }

    const linked = new Set(role.functionalities.map((functionality) => functionality.name));
    const unlinked = functionalities.filter((functionality) => !linked.has(functionality.name));
    if (unlinked.length > 0) {
      role.functionalities = [...role.functionalities, ...unlinked];
      await repository.save(role);
    }
  }
};

export default seedRoles;
