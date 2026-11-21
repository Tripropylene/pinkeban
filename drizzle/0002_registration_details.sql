ALTER TABLE seats ADD COLUMN wechat_id TEXT COLLATE NOCASE;
--> statement-breakpoint
ALTER TABLE seats ADD COLUMN joined_at INTEGER;
--> statement-breakpoint
CREATE UNIQUE INDEX seats_group_wechat ON seats(group_id, wechat_id) WHERE wechat_id IS NOT NULL;
--> statement-breakpoint
ALTER TABLE groups ADD COLUMN filled_at INTEGER;
