CREATE TABLE "click_log" (
	"id" serial PRIMARY KEY NOT NULL,
	"short_code" varchar(10) NOT NULL,
	"original_url" text NOT NULL,
	"clicked_at" timestamp with time zone DEFAULT now() NOT NULL,
	"ip_address" varchar(45),
	"user_agent" text,
	"referer" text,
	"country" varchar(2),
	"city" varchar(100),
	"device_type" varchar(20),
	"browser" varchar(50),
	"os" varchar(50),
	"redirect_time" integer
);
--> statement-breakpoint
CREATE TABLE "daily_analytics" (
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
CREATE TABLE "export_job" (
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
CREATE TABLE "hourly_analytics" (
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
CREATE TABLE "link_activity" (
	"id" serial PRIMARY KEY NOT NULL,
	"link_id" text NOT NULL,
	"action" varchar(50) NOT NULL,
	"old_values" jsonb,
	"new_values" jsonb,
	"ip_address" varchar(45),
	"user_agent" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"actor_id" varchar(100)
);
--> statement-breakpoint
CREATE TABLE "redirect_stats" (
	"id" serial PRIMARY KEY NOT NULL,
	"short_code" varchar(10) NOT NULL,
	"total_clicks" integer DEFAULT 0 NOT NULL,
	"unique_clicks" integer DEFAULT 0 NOT NULL,
	"today_clicks" integer DEFAULT 0 NOT NULL,
	"week_clicks" integer DEFAULT 0 NOT NULL,
	"month_clicks" integer DEFAULT 0 NOT NULL,
	"last_clicked_at" timestamp with time zone,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "redirect_stats_short_code_unique" UNIQUE("short_code")
);
--> statement-breakpoint
CREATE TABLE "short_urls" (
	"id" text PRIMARY KEY NOT NULL,
	"short_code" text NOT NULL,
	"original_url" text NOT NULL,
	"custom_alias" text,
	"title" varchar(200),
	"description" text,
	"tags" text,
	"is_active" boolean DEFAULT true NOT NULL,
	"total_clicks" integer DEFAULT 0 NOT NULL,
	"unique_clicks" integer DEFAULT 0 NOT NULL,
	"last_clicked_at" timestamp with time zone,
	"expires_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone,
	"delete_scheduled_at" timestamp with time zone,
	"created_by" varchar(100),
	CONSTRAINT "short_urls_short_code_unique" UNIQUE("short_code"),
	CONSTRAINT "short_urls_custom_alias_unique" UNIQUE("custom_alias")
);
--> statement-breakpoint
ALTER TABLE "link_activity" ADD CONSTRAINT "link_activity_link_id_short_urls_id_fk" FOREIGN KEY ("link_id") REFERENCES "public"."short_urls"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "idx_click_log_short_code" ON "click_log" USING btree ("short_code");--> statement-breakpoint
CREATE INDEX "idx_click_log_clicked_at" ON "click_log" USING btree ("clicked_at");--> statement-breakpoint
CREATE INDEX "idx_click_log_code_date" ON "click_log" USING btree ("short_code","clicked_at");--> statement-breakpoint
CREATE INDEX "idx_daily_code_date" ON "daily_analytics" USING btree ("short_code","date");--> statement-breakpoint
CREATE INDEX "idx_daily_date" ON "daily_analytics" USING btree ("date");--> statement-breakpoint
CREATE INDEX "idx_export_short_code" ON "export_job" USING btree ("short_code");--> statement-breakpoint
CREATE INDEX "idx_export_status" ON "export_job" USING btree ("status");--> statement-breakpoint
CREATE INDEX "idx_export_created" ON "export_job" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "idx_hourly_code_hour" ON "hourly_analytics" USING btree ("short_code","hour");--> statement-breakpoint
CREATE INDEX "idx_hourly_hour" ON "hourly_analytics" USING btree ("hour");--> statement-breakpoint
CREATE INDEX "idx_activity_link" ON "link_activity" USING btree ("link_id");--> statement-breakpoint
CREATE INDEX "idx_activity_action" ON "link_activity" USING btree ("action");--> statement-breakpoint
CREATE INDEX "idx_activity_created" ON "link_activity" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "idx_redirect_stats_short_code" ON "redirect_stats" USING btree ("short_code");--> statement-breakpoint
CREATE INDEX "idx_short_urls_code" ON "short_urls" USING btree ("short_code");--> statement-breakpoint
CREATE INDEX "idx_short_urls_created" ON "short_urls" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "idx_short_urls_deleted" ON "short_urls" USING btree ("deleted_at");--> statement-breakpoint
CREATE INDEX "idx_short_urls_active_created" ON "short_urls" USING btree ("is_active","created_at");--> statement-breakpoint
CREATE INDEX "idx_short_urls_clicks" ON "short_urls" USING btree ("total_clicks" DESC NULLS LAST);--> statement-breakpoint
CREATE INDEX "idx_short_urls_last_clicked" ON "short_urls" USING btree ("last_clicked_at" DESC NULLS LAST);--> statement-breakpoint
CREATE INDEX "idx_created_at" ON "short_urls" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "idx_is_active" ON "short_urls" USING btree ("is_active");--> statement-breakpoint
CREATE INDEX "idx_short_code_active" ON "short_urls" USING btree ("short_code","is_active");--> statement-breakpoint
CREATE INDEX "idx_custom_alias_active" ON "short_urls" USING btree ("custom_alias","is_active");