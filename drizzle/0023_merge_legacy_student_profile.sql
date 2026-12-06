INSERT INTO student_profile_links (visitor, profile_visitor)
SELECT old.visitor, current.visitor
FROM student_profiles old
JOIN student_profiles current ON current.student_id = 'LC-D43E059B3D64'
WHERE old.student_id = 'LC-8801E7558099' AND old.visitor <> current.visitor
  AND lower(trim(old.email)) = lower(trim(current.email))
  AND lower(trim(old.english_name)) = lower(trim(current.english_name))
  AND current.family_name <> '' AND current.given_name <> ''
  AND NOT EXISTS (SELECT 1 FROM student_profile_links WHERE visitor = current.visitor)
ON CONFLICT(visitor) DO NOTHING;
--> statement-breakpoint
DELETE FROM student_profile_recovery_codes
WHERE profile_visitor IN (
  SELECT old.visitor FROM student_profiles old
  JOIN student_profile_links link ON link.visitor = old.visitor
  JOIN student_profiles current ON current.visitor = link.profile_visitor
  WHERE old.student_id = 'LC-8801E7558099' AND current.student_id = 'LC-D43E059B3D64'
);
