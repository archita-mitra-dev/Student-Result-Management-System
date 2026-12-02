-- MAKAUT notification Ref No. MAKAUT/RE-106/626 dated 29.10.2026:
-- Scheme of Internal Assessment for Theory and Practical subjects.
--
-- Theory internal assessment is 30 marks:
--   Continuous Assessment   15  three CAs, each out of 25; best two averaged, then converted to 15
--   Assignment / Quiz       10
--   Attendance Regularity and Participation  5
-- ECA and WCA are no longer part of the theory internal assessment.
-- Practical internal assessment is unchanged (PCA scheme as prescribed for the subject).
-- The old CA1/CA2, ECA and WCA rules are removed from the system (theory scheme v1 is no longer calculated).

UPDATE assessment_schemes SET is_current = FALSE WHERE scheme_type = 'theory';

INSERT INTO assessment_schemes (scheme_type, version, name, config, is_current)
SELECT 'theory', COALESCE(MAX(version), 0) + 1,
       'Theory v2 (MAKAUT/RE-106/626, 29.10.2026)',
       '{"ca_max":25,"ca_contribution":15,"aq_max":10,"aq_contribution":10,"att_max":5,"att_contribution":5,"ese_max":70,"ese_contribution":70}'::jsonb,
       TRUE
  FROM assessment_schemes WHERE scheme_type = 'theory';

-- Every theory offering moves to the new scheme. Saved CA1, CA2 and ESE marks are kept; ECA and WCA components
-- and their marks are deleted. The notification says marks already entered are not final and must be uploaded
-- afresh, so offerings that were already submitted or published will show the new CA3, Assignment/Quiz and
-- Attendance marks as missing until they are reopened and completed. Final marks and grades already stored
-- in subject_results are not touched.
UPDATE subject_offerings o
   SET scheme_id = (SELECT id FROM assessment_schemes WHERE scheme_type = 'theory' AND is_current),
       updated_at = now()
  FROM subjects s
 WHERE s.id = o.subject_id AND s.subject_type = 'theory';

DELETE FROM assessment_components c
 USING subject_offerings o, assessment_schemes sc
 WHERE c.offering_id = o.id AND sc.id = o.scheme_id
   AND sc.scheme_type = 'theory' AND sc.is_current
   AND c.code IN ('ECA', 'WCA');

UPDATE assessment_components c
   SET label = 'Continuous Assessment 1', contribution_max = 15, updated_at = now()
  FROM subject_offerings o, assessment_schemes sc
 WHERE c.offering_id = o.id AND sc.id = o.scheme_id AND sc.scheme_type = 'theory' AND sc.is_current AND c.code = 'CA1';

UPDATE assessment_components c
   SET label = 'Continuous Assessment 2', updated_at = now()
  FROM subject_offerings o, assessment_schemes sc
 WHERE c.offering_id = o.id AND sc.id = o.scheme_id AND sc.scheme_type = 'theory' AND sc.is_current AND c.code = 'CA2';

UPDATE assessment_components c
   SET sort_order = 6, updated_at = now()
  FROM subject_offerings o, assessment_schemes sc
 WHERE c.offering_id = o.id AND sc.id = o.scheme_id AND sc.scheme_type = 'theory' AND sc.is_current AND c.code = 'ESE';

INSERT INTO assessment_components (offering_id, code, label, category, raw_max, contribution_max, sort_order, conducted_by)
SELECT o.id, v.code, v.label, 'internal',
       CASE v.code WHEN 'CA3' THEN (sc.config->>'ca_max')::numeric WHEN 'AQ' THEN (sc.config->>'aq_max')::numeric ELSE (sc.config->>'att_max')::numeric END,
       CASE v.code WHEN 'CA3' THEN 0 WHEN 'AQ' THEN (sc.config->>'aq_contribution')::numeric ELSE (sc.config->>'att_contribution')::numeric END,
       v.ord, v.by
  FROM subject_offerings o
  JOIN assessment_schemes sc ON sc.id = o.scheme_id AND sc.scheme_type = 'theory' AND sc.is_current
  CROSS JOIN (VALUES
    ('CA3',  'Continuous Assessment 3',                    3, 'College'),
    ('AQ',   'Assignment / Quiz',                          4, 'College / Teacher'),
    ('ATT',  'Attendance Regularity and Participation',    5, 'College / Teacher')
  ) AS v(code, label, ord, by)
 WHERE NOT EXISTS (SELECT 1 FROM assessment_components x WHERE x.offering_id = o.id AND x.code = v.code);

-- Per-subject WCA maximum is no longer used.
ALTER TABLE subject_offerings DROP COLUMN IF EXISTS wca_max;
