CREATE TABLE group_comments (
  id TEXT PRIMARY KEY NOT NULL,
  group_id TEXT NOT NULL REFERENCES groups(id) ON DELETE CASCADE,
  author TEXT NOT NULL,
  nickname TEXT NOT NULL,
  body TEXT NOT NULL,
  parent_id TEXT REFERENCES group_comments(id),
  created_at INTEGER NOT NULL,
  deleted_at INTEGER
);
--> statement-breakpoint
CREATE INDEX group_comments_group_created ON group_comments(group_id, created_at, id);
