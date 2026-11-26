CREATE TABLE student_profile_recovery_codes (
  profile_visitor TEXT PRIMARY KEY NOT NULL REFERENCES student_profiles(visitor),
  code_hash TEXT UNIQUE NOT NULL,
  expires_at INTEGER NOT NULL,
  redeemed_by TEXT
);
