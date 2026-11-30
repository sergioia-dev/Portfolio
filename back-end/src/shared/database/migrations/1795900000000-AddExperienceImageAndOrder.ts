import type { MigrationInterface, QueryRunner } from "typeorm";

export class AddExperienceImageAndOrder1795900000000 implements MigrationInterface {
  name = "AddExperienceImageAndOrder1795900000000";

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "experiences_id" ADD "image_url" character varying(2048)`);
    await queryRunner.query(
      `ALTER TABLE "experiences_id" ADD "experience_order" integer NOT NULL DEFAULT 0`,
    );
    await queryRunner.query(`
      WITH ordered AS (
        SELECT id, ROW_NUMBER() OVER (PARTITION BY user_id ORDER BY start_date DESC, id ASC) AS pos
        FROM "experiences_id"
      )
      UPDATE "experiences_id" e SET "experience_order" = ordered.pos
      FROM ordered WHERE e.id = ordered.id
    `);
    await queryRunner.query(
      `CREATE INDEX "IDX_experiences_id_user_order" ON "experiences_id" ("user_id", "experience_order")`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX "IDX_experiences_id_user_order"`);
    await queryRunner.query(`ALTER TABLE "experiences_id" DROP COLUMN "experience_order"`);
    await queryRunner.query(`ALTER TABLE "experiences_id" DROP COLUMN "image_url"`);
  }
}
