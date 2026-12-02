-- Assessment schemes become data that an administrator edits (Admin > Customise > Assessment schemes).
-- A scheme is now a list of weighted groups, each made of components, with a rule for combining them
-- (average of all, best N, or sum). See docs/assessment-rules.md for the format.
-- This migration rewrites the stored theory and practical configurations into that format. The numbers
-- are the same as before, so calculated marks do not change.

-- Theory (MAKAUT/RE-106/626, 29.10.2026): best two of CA1..CA3 to 15, Assignment/Quiz 10, Attendance 5, end-sem 70.
UPDATE assessment_schemes SET config = jsonb_build_object('format', 'groups', 'groups', jsonb_build_array(
  jsonb_build_object('code','CA','label','Continuous Assessment','category','internal','contribution',(config->>'ca_contribution')::numeric,'mode','best_n','n',2,
    'components', jsonb_build_array(
      jsonb_build_object('code','CA1','label','Continuous Assessment 1','raw_max',(config->>'ca_max')::numeric,'conducted_by','College'),
      jsonb_build_object('code','CA2','label','Continuous Assessment 2','raw_max',(config->>'ca_max')::numeric,'conducted_by','College'),
      jsonb_build_object('code','CA3','label','Continuous Assessment 3','raw_max',(config->>'ca_max')::numeric,'conducted_by','College'))),
  jsonb_build_object('code','AQ','label','Assignment / Quiz','category','internal','contribution',(config->>'aq_contribution')::numeric,'mode','average',
    'components', jsonb_build_array(jsonb_build_object('code','AQ','label','Assignment / Quiz','raw_max',(config->>'aq_max')::numeric,'conducted_by','College / Teacher'))),
  jsonb_build_object('code','ATT','label','Attendance Regularity and Participation','category','internal','contribution',(config->>'att_contribution')::numeric,'mode','average',
    'components', jsonb_build_array(jsonb_build_object('code','ATT','label','Attendance Regularity and Participation','raw_max',(config->>'att_max')::numeric,'conducted_by','College / Teacher'))),
  jsonb_build_object('code','ESE','label','Theory End-Semester Examination','category','external','contribution',(config->>'ese_contribution')::numeric,'mode','average',
    'components', jsonb_build_array(jsonb_build_object('code','ESE','label','Theory End-Semester Examination','raw_max',(config->>'ese_max')::numeric,'conducted_by','University')))
))
WHERE scheme_type = 'theory' AND config ? 'aq_max';

-- Practical: PCA1 and PCA2 averaged to 40, practical end-semester 60.
UPDATE assessment_schemes SET config = jsonb_build_object('format', 'groups', 'groups', jsonb_build_array(
  jsonb_build_object('code','PCA','label','Practical Continuous Assessment','category','internal','contribution',(config->>'pca_contribution')::numeric,'mode','average',
    'components', jsonb_build_array(
      jsonb_build_object('code','PCA1','label','Practical CA 1','raw_max',(config->>'pca_max')::numeric,'conducted_by','College'),
      jsonb_build_object('code','PCA2','label','Practical CA 2','raw_max',(config->>'pca_max')::numeric,'conducted_by','College'))),
  jsonb_build_object('code','PESE','label','Practical End-Semester Examination','category','external','contribution',(config->>'pese_contribution')::numeric,'mode','average',
    'components', jsonb_build_array(jsonb_build_object('code','PESE','label','Practical End-Semester Examination','raw_max',(config->>'pese_max')::numeric,'conducted_by','External Examiner')))
))
WHERE scheme_type = 'practical' AND config ? 'pca_max';

-- The retired theory v1 (CA1/CA2, ECA, WCA) is kept only because published results still point at it.
-- It is marked archived: it is shown read only and can never be used for an offering.
UPDATE assessment_schemes SET config = config || '{"archived": true}'::jsonb
WHERE scheme_type = 'theory' AND config ? 'eca_max';
