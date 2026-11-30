import type { MigrationInterface, QueryRunner } from "typeorm";

export class CreateExperienceTagSchema1796000000000 implements MigrationInterface {
  name = "CreateExperienceTagSchema1796000000000";

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "experience_tags" ("experience_id" uuid NOT NULL, "tag_id" uuid NOT NULL, CONSTRAINT "PK_experience_tags" PRIMARY KEY ("experience_id", "tag_id"))`,
    );
    await queryRunner.query(
      `ALTER TABLE "experience_tags" ADD CONSTRAINT "FK_experience_tags_experience" FOREIGN KEY ("experience_id") REFERENCES "experiences_id"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "experience_tags" ADD CONSTRAINT "FK_experience_tags_tag" FOREIGN KEY ("tag_id") REFERENCES "tags"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "experience_tags" DROP CONSTRAINT "FK_experience_tags_tag"`,
    );
    await queryRunner.query(
      `ALTER TABLE "experience_tags" DROP CONSTRAINT "FK_experience_tags_experience"`,
    );
    await queryRunner.query(`DROP TABLE "experience_tags"`);
  }
}
