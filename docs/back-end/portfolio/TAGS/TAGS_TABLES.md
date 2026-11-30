# Tags tables

```sql
CREATE TABLE IF NOT EXISTS "tags" (
	"id" UUID NOT NULL,
	"user_id" UUID NOT NULL,
	"name" VARCHAR(50) NOT NULL ,
	"filterable" BOOLEAN NOT NULL,
	"tag_order" INTEGER NOT NULL DEFAULT 0,
	"image_url" VARCHAR(2048),
    "docs_url" VARCHAR(2048),
	PRIMARY KEY("id")
);
```

`tag_order` is a per-user, 1-based, contiguous position (`1 … n` with no gaps or duplicates). The API exposes it as `order`; the column is named `tag_order` because `order` is a reserved SQL word. `AddTagOrder1795800000000` backfills the column alphabetically by `name`, which matches the order users saw before the column existed.
