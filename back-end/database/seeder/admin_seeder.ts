import type { DataSource } from "typeorm";
import Role from "../../src/shared/database/user/role.entity";
import User from "../../src/shared/database/user/user.entity";

const ADMIN_EMAILS = ["sergioidarraga2110@gmail.com"];

const seedAdmins = async (dataSource: DataSource) => {
  const role = await dataSource.getRepository(Role).findOne({ where: { name: "ADMIN" } });
  if (!role) throw new Error("The role seeder must run before the admin seeder");

  const repository = dataSource.getRepository(User);
  for (const email of ADMIN_EMAILS) {
    const user = await repository.findOne({
      where: { email },
      relations: { rol: true },
    });
    if (!user || user.rol.id === role.id) continue;

    user.rol = role;
    await repository.save(user);
  }
};

export default seedAdmins;
