CREATE TABLE IF NOT EXISTS "daily_analytics" (
	"id" serial PRIMARY KEY NOT NULL,
	"short_code" varchar(10) NOT NULL,
	"date" timestamp NOT NULL,
	"total_clicks" integer DEFAULT 0 NOT NULL,
	"unique_clicks" integer DEFAULT 0 NOT NULL,
	"device_breakdown" jsonb,
	"browser_breakdown" jsonb,
	"country_breakdown" jsonb,
	"hourly_distribution" jsonb,
	"referrer_breakdown" jsonb,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "export_job" (
	"id" serial PRIMARY KEY NOT NULL,
	"short_code" varchar(10) NOT NULL,
	"start_date" timestamp NOT NULL,
	"end_date" timestamp NOT NULL,
	"format" varchar(10) DEFAULT 'csv',
	"status" varchar(20) DEFAULT 'pending',
	"progress" integer DEFAULT 0,
	"file_url" text,
	"record_count" integer DEFAULT 0,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"completed_at" timestamp,
	"expires_at" timestamp
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "hourly_analytics" (
	"id" serial PRIMARY KEY NOT NULL,
	"short_code" varchar(10) NOT NULL,
	"hour" timestamp with time zone NOT NULL,
	"total_clicks" integer DEFAULT 0 NOT NULL,
	"unique_clicks" integer DEFAULT 0 NOT NULL,
	"active_users" integer DEFAULT 0 NOT NULL,
	"avg_redirect_time" integer,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "idx_daily_code_date" ON "daily_analytics" USING btree ("short_code","date");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "idx_daily_date" ON "daily_analytics" USING btree ("date");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "idx_export_short_code" ON "export_job" USING btree ("short_code");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "idx_export_status" ON "export_job" USING btree ("status");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "idx_export_created" ON "export_job" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "idx_hourly_code_hour" ON "hourly_analytics" USING btree ("short_code","hour");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "idx_hourly_hour" ON "hourly_analytics" USING btree ("hour");