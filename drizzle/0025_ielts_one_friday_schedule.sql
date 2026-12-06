UPDATE groups
SET schedule = (
  SELECT json_group_array(json(
    CASE WHEN json_extract(value, '$.day') = 5
      THEN json_set(value, '$.start', '20:00', '$.end', '22:00')
      ELSE value END
  ))
  FROM json_each(groups.schedule)
)
WHERE id = 'd50040a2-92a7-56e1-9b4f-e01aa2cb534a'
  AND kind = 'official' AND cancelled_at IS NULL;
