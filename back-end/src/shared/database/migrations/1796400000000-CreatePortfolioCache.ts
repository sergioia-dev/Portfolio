import type { MigrationInterface, QueryRunner } from "typeorm";

export class CreatePortfolioCache1796400000000 implements MigrationInterface {
  name = "CreatePortfolioCache1796400000000";

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "portfolio_cache" (
        "user_id" uuid NOT NULL,
        "language" varchar(30) NOT NULL,
        "payload" jsonb NOT NULL,
        "created_at" timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT "PK_portfolio_cache" PRIMARY KEY ("user_id", "language"),
        CONSTRAINT "FK_portfolio_cache_user" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE
      )`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE "portfolio_cache"`);
  }
}
