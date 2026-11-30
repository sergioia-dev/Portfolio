# Experiences Tables

In this section we are describing the tables required for completing the implementation of the module.

```sql
CREATE TABLE IF NOT EXISTS "experiences_id" (
	"id" UUID NOT NULL,
	"website_url" VARCHAR(2048),
	"start_date" DATE NOT NULL,
	"end_date" DATE,
	"image_url" VARCHAR(2048),
	"experience_order" INT NOT NULL DEFAULT 100,
	"user_id" UUID NOT NULL,
	PRIMARY KEY("id")
);
```

```sql
CREATE TABLE IF NOT EXISTS "experiences" (
	"id" UUID NOT NULL,
	"title" VARCHAR(255) DEFAULT '100' NOT NULL,
	"description" VARCHAR(1000) NOT NULL,
	"language_id" UUID NOT NULL,
	PRIMARY KEY("id", "language_id")
);
```

```sql
CREATE TABLE IF NOT EXISTS "experience_tags" (
	"experience_id" UUID NOT NULL,
	"tag_id" UUID NOT NULL,
	PRIMARY KEY("experience_id", "tag_id")
);
```

The `experience_tags` table backs the `@ManyToMany(() => Tag)` relation on `Experience`
(`@JoinTable({ name: "experience_tags", joinColumn: { name: "experience_id", referencedColumnName: "id" }, inverseJoinColumn: { name: "tag_id", referencedColumnName: "id" } })`).
Both foreign keys cascade on delete, so deleting an experience or a tag removes the link rows.
