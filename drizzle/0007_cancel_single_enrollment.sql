DELETE FROM seats
WHERE group_id = '295b19d3-de1f-4be8-8899-23ea8f6d6f1a' AND joined_at = 1795008983114
  AND (SELECT count(*) FROM seats WHERE group_id = '295b19d3-de1f-4be8-8899-23ea8f6d6f1a' AND joined_at = 1795008983114) = 1;
--> statement-breakpoint
UPDATE groups
SET filled_at = NULL
WHERE id = '295b19d3-de1f-4be8-8899-23ea8f6d6f1a' AND filled_at IS NOT NULL
  AND (SELECT count(*) FROM seats WHERE group_id = groups.id) < capacity;
