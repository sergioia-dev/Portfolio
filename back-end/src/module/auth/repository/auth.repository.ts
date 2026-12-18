import type { DataSource } from "typeorm";
import Provider from "../../../shared/database/user/provider.entity";
import Role from "../../../shared/database/user/role.entity";
import User from "../../../shared/database/user/user.entity";
import UserInformation from "../../../shared/database/user/user_information.entity";

export interface NewUserInformation {
  imageUrl: string | null;
  fullName: string | null;
  githubUrl: string | null;
}

export interface NewUser {
  id: string;
  username: string;
  email: string | null;
  password: string | null;
  provider: Provider;
  rol: Role;
  providerUserId?: string | null;
  information?: NewUserInformation;
}

export default class AuthRepository {
  constructor(private readonly dataSource: DataSource) {}

  findByEmail(email: string): Promise<User | null> {
    return this.dataSource.getRepository(User).findOne({ where: { email } });
  }

  findByEmailWithProvider(email: string): Promise<User | null> {
    return this.dataSource.getRepository(User).findOne({
      where: { email },
      relations: { provider: true },
    });
  }

  async linkToProvider(userId: string, provider: Provider, providerUserId: string): Promise<void> {
    await this.dataSource
      .getRepository(User)
      .update({ id: userId }, { provider: { id: provider.id }, providerUserId, password: null });
  }

  findByUsername(username: string): Promise<User | null> {
    return this.dataSource.getRepository(User).findOne({ where: { username } });
  }

  findByProviderUserId(providerName: string, providerUserId: string): Promise<User | null> {
    return this.dataSource.getRepository(User).findOne({
      where: { provider: { name: providerName }, providerUserId },
      relations: { rol: { functionalities: true } },
    });
  }

  findByEmailWithRole(email: string): Promise<User | null> {
    return this.dataSource.getRepository(User).findOne({
      where: { email },
      relations: { rol: { functionalities: true } },
    });
  }

  findByIdWithRole(id: string): Promise<User | null> {
    return this.dataSource.getRepository(User).findOne({
      where: { id },
      relations: { rol: { functionalities: true } },
    });
  }

  findRoleByName(name: string): Promise<Role | null> {
    return this.dataSource.getRepository(Role).findOne({ where: { name } });
  }

  findProviderByName(name: string): Promise<Provider | null> {
    return this.dataSource.getRepository(Provider).findOne({ where: { name } });
  }

  async create(user: NewUser): Promise<User> {
    const repository = this.dataSource.getRepository(User);
    if (!user.information) return repository.save(repository.create(user));

    const { information, ...account } = user;
    const saved = await repository.save(repository.create(account));
    const informationRepository = this.dataSource.getRepository(UserInformation);
    await informationRepository.save(
      informationRepository.create({ id: saved.id, ...information }),
    );
    return saved;
  }
}
