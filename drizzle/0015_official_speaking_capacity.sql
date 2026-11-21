CREATE TABLE groups_new (
  id TEXT PRIMARY KEY NOT NULL,
  creator TEXT,
  kind TEXT NOT NULL CHECK (kind IN ('student','official')),
  language TEXT NOT NULL,
  level TEXT NOT NULL,
  schedule TEXT NOT NULL,
  capacity INTEGER NOT NULL CHECK (capacity BETWEEN 5 AND 10),
  created_at INTEGER NOT NULL,
  filled_at INTEGER,
  cancelled_at INTEGER,
  CHECK ((kind = 'official' AND creator IS NULL)
    OR (kind = 'student' AND creator IS NOT NULL))
);
--> statement-breakpoint
INSERT INTO groups_new (rowid,id,creator,kind,language,level,schedule,capacity,created_at,filled_at,cancelled_at) SELECT rowid,id,creator,kind,language,level,schedule,capacity,created_at,filled_at,cancelled_at FROM groups;
--> statement-breakpoint
CREATE TABLE seats_new (
  group_id TEXT NOT NULL REFERENCES groups_new(id) ON DELETE CASCADE,
  visitor TEXT NOT NULL,
  nickname TEXT NOT NULL,
  wechat_id TEXT COLLATE NOCASE,
  joined_at INTEGER,
  english_name TEXT,
  PRIMARY KEY (group_id, visitor)
);
--> statement-breakpoint
INSERT INTO seats_new (rowid,group_id,visitor,nickname,wechat_id,joined_at,english_name) SELECT rowid,group_id,visitor,nickname,wechat_id,joined_at,english_name FROM seats;
--> statement-breakpoint
CREATE TABLE group_notes_new (
  group_id TEXT PRIMARY KEY NOT NULL REFERENCES groups_new(id) ON DELETE CASCADE,
  note TEXT NOT NULL
);
--> statement-breakpoint
INSERT INTO group_notes_new (rowid,group_id,note) SELECT rowid,group_id,note FROM group_notes;
--> statement-breakpoint
CREATE TABLE group_comments_new (
  id TEXT PRIMARY KEY NOT NULL,
  group_id TEXT NOT NULL REFERENCES groups_new(id) ON DELETE CASCADE,
  author TEXT NOT NULL,
  nickname TEXT NOT NULL,
  body TEXT NOT NULL,
  parent_id TEXT REFERENCES group_comments_new(id),
  created_at INTEGER NOT NULL,
  deleted_at INTEGER,
  source_group_id TEXT
);
--> statement-breakpoint
INSERT INTO group_comments_new (rowid,id,group_id,author,nickname,body,parent_id,created_at,deleted_at,source_group_id)
SELECT rowid,id,group_id,author,nickname,body,parent_id,created_at,deleted_at,source_group_id FROM group_comments;
--> statement-breakpoint
UPDATE group_comments SET parent_id = NULL;
--> statement-breakpoint
DROP TABLE group_comments;
--> statement-breakpoint
DROP TABLE group_notes;
--> statement-breakpoint
DROP TABLE seats;
--> statement-breakpoint
DROP TABLE groups;
--> statement-breakpoint
ALTER TABLE groups_new RENAME TO groups;
--> statement-breakpoint
ALTER TABLE seats_new RENAME TO seats;
--> statement-breakpoint
ALTER TABLE group_notes_new RENAME TO group_notes;
--> statement-breakpoint
CREATE UNIQUE INDEX seats_group_wechat ON seats(group_id, wechat_id) WHERE wechat_id IS NOT NULL;

--> statement-breakpoint
ALTER TABLE group_comments_new RENAME TO group_comments;
--> statement-breakpoint
CREATE INDEX group_comments_group_created ON group_comments(group_id, created_at, id);

--> statement-breakpoint
UPDATE groups
SET capacity = max(7, (SELECT count(*) FROM seats WHERE group_id = groups.id)),
    filled_at = CASE
      WHEN (SELECT count(*) FROM seats WHERE group_id = groups.id) >= 7
        THEN COALESCE(filled_at, unixepoch('now') * 1000)
      ELSE NULL
    END
WHERE id = '1dd92270-4e1a-4c84-b0ae-cef57c38259e' AND cancelled_at IS NULL;

--> statement-breakpoint
UPDATE groups
SET capacity = max(8, (SELECT count(*) FROM seats WHERE group_id = groups.id)),
    filled_at = CASE
      WHEN (SELECT count(*) FROM seats WHERE group_id = groups.id) >= 8
        THEN COALESCE(filled_at, unixepoch('now') * 1000)
      ELSE NULL
    END
WHERE id = '0e7d4f90-5bd4-409d-9728-39fc9faf0e9e' AND cancelled_at IS NULL;
