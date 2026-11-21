UPDATE groups
SET schedule = (
  SELECT json_group_array(json(value))
  FROM json_each(groups.schedule)
  WHERE json_extract(value, '$.day') <> 5
)
WHERE id = '1a71ba0a-0bad-4c88-8cd8-9f1074f3ee26' AND kind = 'student' AND cancelled_at IS NULL;
--> statement-breakpoint
UPDATE group_notes
SET note = replace(note, '想每周上五次课', '想每周上四次课')
WHERE group_id = '1a71ba0a-0bad-4c88-8cd8-9f1074f3ee26' AND instr(note, '想每周上五次课') > 0;
