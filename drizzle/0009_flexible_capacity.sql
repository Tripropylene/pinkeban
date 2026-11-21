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
  CHECK ((kind = 'official' AND creator IS NULL AND capacity = 10)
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
