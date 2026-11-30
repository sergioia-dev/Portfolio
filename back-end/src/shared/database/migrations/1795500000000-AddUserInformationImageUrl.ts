import type { MigrationInterface, QueryRunner } from "typeorm";

export class AddUserInformationImageUrl1795500000000 implements MigrationInterface {
  name = "AddUserInformationImageUrl1795500000000";

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "user_information" ADD "image_url" character varying(2048)`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "user_information" DROP COLUMN "image_url"`);
  }
}
