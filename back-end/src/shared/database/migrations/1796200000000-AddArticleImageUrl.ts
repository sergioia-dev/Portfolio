import type { MigrationInterface, QueryRunner } from "typeorm";

export class AddArticleImageUrl1796200000000 implements MigrationInterface {
  name = "AddArticleImageUrl1796200000000";

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "articles_id" ADD "image_url" character varying(2048) NOT NULL DEFAULT ''`,
    );
    await queryRunner.query(`ALTER TABLE "articles_id" ALTER COLUMN "image_url" DROP DEFAULT`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "articles_id" DROP COLUMN "image_url"`);
  }
}
