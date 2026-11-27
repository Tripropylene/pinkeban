DELETE FROM seats
WHERE group_id = '26ab94b7-3d17-4a84-a6e7-931f81e98ba9' AND joined_at = 1795360774722
  AND (SELECT count(*) FROM seats WHERE group_id = '26ab94b7-3d17-4a84-a6e7-931f81e98ba9' AND joined_at = 1795360774722) = 1
  AND EXISTS (
    SELECT 1 FROM groups g JOIN group_lock_numbers n ON n.group_id = g.id
    WHERE g.id = seats.group_id AND g.language = '英语口语'
      AND g.fixed_number = 22 AND g.cancelled_at IS NULL
      AND g.filled_at IS NOT NULL AND n.number = 18
  );
