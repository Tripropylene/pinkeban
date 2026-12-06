UPDATE groups
SET capacity = 5,
    filled_at = CASE
      WHEN (SELECT count(*) FROM seats WHERE group_id = groups.id) = 5
        THEN COALESCE(filled_at, CAST(strftime('%s', 'now') AS INTEGER) * 1000)
      ELSE NULL
    END
WHERE id = '31cc5318-be3e-4f16-b268-9484a84b7e63'
  AND language = '英语口语' AND cancelled_at IS NULL
  AND (SELECT count(*) FROM seats WHERE group_id = groups.id) <= 5;
