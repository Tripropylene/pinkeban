CREATE TABLE student_profiles (
  visitor TEXT PRIMARY KEY NOT NULL,
  student_id TEXT NOT NULL UNIQUE,
  nickname TEXT NOT NULL,
  wechat_id TEXT NOT NULL COLLATE NOCASE UNIQUE,
  english_name TEXT NOT NULL,
  pinyin_name TEXT NOT NULL,
  email TEXT NOT NULL,
  whatsapp TEXT NOT NULL,
  whatsapp_pending INTEGER NOT NULL CHECK (whatsapp_pending IN (0,1)),
  returning_student INTEGER NOT NULL CHECK (returning_student IN (0,1)),
  previous_course TEXT NOT NULL,
  school_student_id TEXT NOT NULL,
  consented_at INTEGER NOT NULL,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  revision INTEGER NOT NULL
);
--> statement-breakpoint
CREATE TABLE student_profile_versions (
  visitor TEXT NOT NULL REFERENCES student_profiles(visitor),
  revision INTEGER NOT NULL,
  payload TEXT NOT NULL,
  saved_at INTEGER NOT NULL,
  PRIMARY KEY (visitor, revision)
);
--> statement-breakpoint
CREATE TABLE profile_rollout_backup (
  table_name TEXT NOT NULL,
  row_key TEXT NOT NULL,
  payload TEXT NOT NULL,
  saved_at INTEGER NOT NULL,
  PRIMARY KEY (table_name, row_key)
);
