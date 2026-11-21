UPDATE groups
SET capacity = 5,
    filled_at = CASE
      WHEN (SELECT count(*) FROM seats WHERE group_id = groups.id) >= 5
        THEN COALESCE(filled_at, unixepoch('now') * 1000)
      ELSE filled_at
    END
WHERE id = '2110df54-ef09-482a-9bd5-5a3f533876e7'
  AND kind = 'student' AND cancelled_at IS NULL AND capacity = 10;
