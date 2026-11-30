import type { MigrationInterface, QueryRunner } from "typeorm";

export class AddTagDocsUrl1795700000000 implements MigrationInterface {
  name = "AddTagDocsUrl1795700000000";

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "tags" ADD "docs_url" character varying(2048)`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "tags" DROP COLUMN "docs_url"`);
  }
}
