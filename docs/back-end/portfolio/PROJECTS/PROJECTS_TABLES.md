# Project Tables

```sql

CREATE TABLE IF NOT EXISTS "projects_id" (
	"id" UUID NOT NULL,
	"user_id" UUID NOT NULL,
	"repository_url" TEXT NOT NULL,
	"website_url" TEXT,
	"project_order" INTEGER NOT NULL DEFAULT 100,
	PRIMARY KEY("id")
);

CREATE TABLE IF NOT EXISTS "projects" (
	"id" UUID NOT NULL,
	"title" VARCHAR(255) NOT NULL,
	"description" VARCHAR(500) NOT NULL,
	"language_id" UUID NOT NULL,
	PRIMARY KEY("id", "language_id")
);

CREATE TABLE IF NOT EXISTS "project_tags" (
	"project_id" UUID NOT NULL,
	"tag_id" UUID NOT NULL,
	PRIMARY KEY("project_id", "tag_id")
);

```

## Notes

- `projects_id.project_order` is the owner-defined display order. It defaults to `100`, and the API renumbers it to a compact `1..n` sequence on create, delete and `PUT /portfolio/projects/order`, so the stored value is always the real position (`order` in the JSON responses).
- `projects_id.user_id` is indexed through `IDX_projects_id_user_order ("user_id", "project_order")`, which serves both the owner filter and the `order_asc` sort.
