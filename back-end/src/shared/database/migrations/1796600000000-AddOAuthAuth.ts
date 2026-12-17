import type { MigrationInterface, QueryRunner } from "typeorm";

export class AddOAuthAuth1796600000000 implements MigrationInterface {
  name = "AddOAuthAuth1796600000000";

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "users" ALTER COLUMN "password" DROP NOT NULL`);
    await queryRunner.query(`ALTER TABLE "users" ADD "provider_user_id" character varying(64)`);
    await queryRunner.query(
      `CREATE UNIQUE INDEX "UQ_users_provider_provider_user_id" ON "users" ("provider_id", "provider_user_id") WHERE "provider_user_id" IS NOT NULL`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX "UQ_users_provider_provider_user_id"`);
    await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "provider_user_id"`);
    await queryRunner.query(`UPDATE "users" SET "password" = '' WHERE "password" IS NULL`);
    await queryRunner.query(`ALTER TABLE "users" ALTER COLUMN "password" SET NOT NULL`);
  }
}
