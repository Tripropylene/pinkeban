UPDATE groups
SET schedule = '[{"day":1,"start":"20:00","end":"22:00"},{"day":3,"start":"19:00","end":"21:00"}]'
WHERE id = '26ab94b7-3d17-4a84-a6e7-931f81e98ba9'
  AND language = '英语口语' AND fixed_number = 22 AND cancelled_at IS NULL;
