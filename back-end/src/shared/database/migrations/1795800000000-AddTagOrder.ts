import type { MigrationInterface, QueryRunner } from "typeorm";

export class AddTagOrder1795800000000 implements MigrationInterface {
  name = "AddTagOrder1795800000000";

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "tags" ADD "tag_order" integer NOT NULL DEFAULT 0`);
    await queryRunner.query(`
      WITH ordered AS (
        SELECT id, ROW_NUMBER() OVER (PARTITION BY user_id ORDER BY name ASC, id ASC) AS pos
        FROM "tags"
      )
      UPDATE "tags" t SET "tag_order" = ordered.pos FROM ordered WHERE t.id = ordered.id
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "tags" DROP COLUMN "tag_order"`);
  }
}
