CREATE TABLE IF NOT EXISTS "short_urls" (
	"id" text PRIMARY KEY NOT NULL,
	"short_code" text NOT NULL,
	"original_url" text NOT NULL,
	"custom_alias" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	"click_count" integer DEFAULT 0 NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	CONSTRAINT "short_urls_short_code_unique" UNIQUE("short_code"),
	CONSTRAINT "short_urls_custom_alias_unique" UNIQUE("custom_alias")
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "idx_created_at" ON "short_urls" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "idx_click_count" ON "short_urls" USING btree ("click_count");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "idx_is_active" ON "short_urls" USING btree ("is_active");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "idx_short_code_active" ON "short_urls" USING btree ("short_code","is_active");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "idx_custom_alias_active" ON "short_urls" USING btree ("custom_alias","is_active");