import type { MigrationInterface, QueryRunner } from "typeorm";

export class AddProjectOrder1796100000000 implements MigrationInterface {
  name = "AddProjectOrder1796100000000";

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "projects_id" ADD "project_order" integer NOT NULL DEFAULT 100`,
    );
    await queryRunner.query(`
      WITH ordered AS (
        SELECT p.id,
               ROW_NUMBER() OVER (
                 PARTITION BY p.user_id
                 ORDER BY COALESCE((
                   SELECT MIN(lower(t.title)) FROM "projects" t WHERE t.id = p.id
                 ), ''), p.id ASC
               ) AS pos
        FROM "projects_id" p
      )
      UPDATE "projects_id" p SET "project_order" = ordered.pos
      FROM ordered WHERE p.id = ordered.id
    `);
    await queryRunner.query(
      `CREATE INDEX "IDX_projects_id_user_order" ON "projects_id" ("user_id", "project_order")`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX "IDX_projects_id_user_order"`);
    await queryRunner.query(`ALTER TABLE "projects_id" DROP COLUMN "project_order"`);
  }
}
