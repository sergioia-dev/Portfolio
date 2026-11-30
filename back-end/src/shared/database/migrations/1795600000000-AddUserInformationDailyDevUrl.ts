import type { MigrationInterface, QueryRunner } from "typeorm";

export class AddUserInformationDailyDevUrl1795600000000 implements MigrationInterface {
  name = "AddUserInformationDailyDevUrl1795600000000";

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "user_information" ADD "daily_dev_url" character varying(2048)`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "user_information" DROP COLUMN "daily_dev_url"`);
  }
}
