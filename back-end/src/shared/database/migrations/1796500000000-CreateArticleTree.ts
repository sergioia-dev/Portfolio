import type { MigrationInterface, QueryRunner } from "typeorm";

export class CreateArticleTree1796500000000 implements MigrationInterface {
  name = "CreateArticleTree1796500000000";

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "articles_id" ADD "parent_id" uuid`);
    await queryRunner.query(
      `ALTER TABLE "articles_id" ADD "created_at" timestamptz NOT NULL DEFAULT now()`,
    );
    await queryRunner.query(
      `ALTER TABLE "articles_id" ADD CONSTRAINT "FK_articles_id_parent" FOREIGN KEY ("parent_id") REFERENCES "articles_id"("id") ON DELETE CASCADE`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_articles_id_parent" ON "articles_id" ("parent_id", "created_at")`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX "IDX_articles_id_parent"`);
    await queryRunner.query(`ALTER TABLE "articles_id" DROP CONSTRAINT "FK_articles_id_parent"`);
    await queryRunner.query(`ALTER TABLE "articles_id" DROP COLUMN "created_at"`);
    await queryRunner.query(`ALTER TABLE "articles_id" DROP COLUMN "parent_id"`);
  }
}
