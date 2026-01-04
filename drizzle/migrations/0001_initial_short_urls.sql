-- Create short_urls table
CREATE TABLE IF NOT EXISTS "short_urls" (
	"id" text PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"short_code" varchar(6) NOT NULL,
	"original_url" varchar(2048) NOT NULL,
	"custom_alias" varchar(20),
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	"click_count" integer DEFAULT 0 NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	CONSTRAINT "short_urls_short_code_unique" UNIQUE("short_code"),
	CONSTRAINT "short_urls_custom_alias_unique" UNIQUE("custom_alias")
);

-- Create indexes
CREATE INDEX IF NOT EXISTS "idx_created_at" ON "short_urls" ("created_at");
CREATE INDEX IF NOT EXISTS "idx_click_count" ON "short_urls" ("click_count");
CREATE INDEX IF NOT EXISTS "idx_is_active" ON "short_urls" ("is_active");
CREATE INDEX IF NOT EXISTS "idx_short_code_active" ON "short_urls" ("short_code", "is_active");
CREATE INDEX IF NOT EXISTS "idx_custom_alias_active" ON "short_urls" ("custom_alias", "is_active");
