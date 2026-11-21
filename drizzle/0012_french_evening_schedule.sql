UPDATE groups
SET schedule = (
  SELECT json_group_array(json(
    CASE WHEN json_extract(value, '$.start') = '07:30' AND json_extract(value, '$.end') = '09:30'
      THEN json_set(value, '$.start', '19:30', '$.end', '21:30')
      ELSE value
    END
  ))
  FROM json_each(groups.schedule)
)
WHERE id = '21947700-2535-4018-9947-2ad1b268ddac'
  AND kind = 'student' AND cancelled_at IS NULL;
