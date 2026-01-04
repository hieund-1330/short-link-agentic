CREATE TABLE IF NOT EXISTS "click_log" (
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
CREATE TABLE IF NOT EXISTS "redirect_stats" (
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
CREATE INDEX IF NOT EXISTS "idx_click_log_short_code" ON "click_log" USING btree ("short_code");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "idx_click_log_clicked_at" ON "click_log" USING btree ("clicked_at");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "idx_click_log_code_date" ON "click_log" USING btree ("short_code","clicked_at");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "idx_redirect_stats_short_code" ON "redirect_stats" USING btree ("short_code");