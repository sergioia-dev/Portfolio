import type { MigrationInterface, QueryRunner } from "typeorm";

export class AddCertificationTranslations1796300000000 implements MigrationInterface {
  name = "AddCertificationTranslations1796300000000";

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX "UQ_certifications_user_title"`);
    await queryRunner.query(`ALTER TABLE "certifications" RENAME TO "certifications_id"`);
    await queryRunner.query(
      `CREATE TABLE "certifications" ("id" uuid NOT NULL, "title" character varying(150) NOT NULL, "description" character varying(1000) NOT NULL, "language_id" uuid NOT NULL, CONSTRAINT "PK_certifications_translation" PRIMARY KEY ("id", "language_id"))`,
    );
    await queryRunner.query(
      `ALTER TABLE "certifications" ADD CONSTRAINT "FK_certifications_certification" FOREIGN KEY ("id") REFERENCES "certifications_id"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "certifications" ADD CONSTRAINT "FK_certifications_language" FOREIGN KEY ("language_id") REFERENCES "languages"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `INSERT INTO "certifications" ("id", "title", "description", "language_id") SELECT "c"."id", "c"."title", "c"."description", "l"."id" FROM "certifications_id" "c" CROSS JOIN "languages" "l" WHERE "l"."name" = 'ES'`,
    );
    await queryRunner.query(`ALTER TABLE "certifications_id" DROP COLUMN "title"`);
    await queryRunner.query(`ALTER TABLE "certifications_id" DROP COLUMN "description"`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "certifications_id" ADD "title" character varying(150) NOT NULL DEFAULT ''`,
    );
    await queryRunner.query(
      `ALTER TABLE "certifications_id" ADD "description" character varying(1000) NOT NULL DEFAULT ''`,
    );
    await queryRunner.query(
      `UPDATE "certifications_id" "c" SET "title" = "t"."title", "description" = "t"."description" FROM "certifications" "t" WHERE "t"."id" = "c"."id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "certifications" DROP CONSTRAINT "FK_certifications_language"`,
    );
    await queryRunner.query(
      `ALTER TABLE "certifications" DROP CONSTRAINT "FK_certifications_certification"`,
    );
    await queryRunner.query(`DROP TABLE "certifications"`);
    await queryRunner.query(`ALTER TABLE "certifications_id" RENAME TO "certifications"`);
    await queryRunner.query(
      `CREATE UNIQUE INDEX "UQ_certifications_user_title" ON "certifications" ("user_id", LOWER("title"))`,
    );
  }
}
