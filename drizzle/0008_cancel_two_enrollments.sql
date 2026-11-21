DELETE FROM seats
WHERE group_id = 'ef19d255-6123-48e9-a3e7-b2744461890e' AND joined_at = 1795021725077
  AND (SELECT count(*) FROM seats WHERE group_id = 'ef19d255-6123-48e9-a3e7-b2744461890e' AND joined_at = 1795021725077) = 1;
--> statement-breakpoint
UPDATE groups
SET filled_at = NULL,
    cancelled_at = CASE WHEN NOT EXISTS (SELECT 1 FROM seats WHERE group_id = groups.id)
      THEN COALESCE(cancelled_at, unixepoch('now') * 1000) ELSE cancelled_at END
WHERE id = 'ef19d255-6123-48e9-a3e7-b2744461890e'
  AND (SELECT count(*) FROM seats WHERE group_id = groups.id) < capacity;
--> statement-breakpoint
DELETE FROM seats
WHERE group_id = 'cb5ff07c-9b6f-4dc8-a64c-cb48707008b2' AND joined_at = 1795021881749
  AND (SELECT count(*) FROM seats WHERE group_id = 'cb5ff07c-9b6f-4dc8-a64c-cb48707008b2' AND joined_at = 1795021881749) = 1;
--> statement-breakpoint
UPDATE groups
SET filled_at = NULL,
    cancelled_at = CASE WHEN NOT EXISTS (SELECT 1 FROM seats WHERE group_id = groups.id)
      THEN COALESCE(cancelled_at, unixepoch('now') * 1000) ELSE cancelled_at END
WHERE id = 'cb5ff07c-9b6f-4dc8-a64c-cb48707008b2'
  AND (SELECT count(*) FROM seats WHERE group_id = groups.id) < capacity;
