const test = require('node:test');
const assert = require('node:assert/strict');
const c = require('../src/services/calc');

const comp = (code, raw_max) => ({ code, label: code, raw_max });
const THEORY = { format: 'groups', groups: [
  { code: 'CA', label: 'Continuous Assessment', category: 'internal', contribution: 15, mode: 'best_n', n: 2, components: [comp('CA1', 25), comp('CA2', 25), comp('CA3', 25)] },
  { code: 'AQ', label: 'Assignment / Quiz', category: 'internal', contribution: 10, mode: 'average', components: [comp('AQ', 10)] },
  { code: 'ATT', label: 'Attendance and Participation', category: 'internal', contribution: 5, mode: 'average', components: [comp('ATT', 5)] },
  { code: 'ESE', label: 'End-Semester', category: 'external', contribution: 70, mode: 'average', components: [comp('ESE', 70)] },
] };
const PRACT = { format: 'groups', groups: [
  { code: 'PCA', label: 'Practical CA', category: 'internal', contribution: 40, mode: 'average', components: [comp('PCA1', 40), comp('PCA2', 40)] },
  { code: 'PESE', label: 'Practical End-Semester', category: 'external', contribution: 60, mode: 'average', components: [comp('PESE', 60)] },
] };
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} != ${b}`);
const T = (o) => c.computeScheme({ CA1: 0, CA2: 0, CA3: 0, AQ: 0, ATT: 0, ESE: 0, ...o }, THEORY, 'theory');

test('CA: best two of CA1, CA2, CA3 (each out of 25) are averaged and converted to 15', () => {
  const r = T({ CA1: 22, CA2: 10, CA3: 20 });
  near(r.contributions.CA, (21 / 25) * 15);
  assert.deepEqual(r.raw.groups.CA.counted, ['CA1', 'CA3']);
  assert.deepEqual(r.raw.groups.CA.dropped, ['CA2']);
  near(r.raw.groups.CA.raw, 21);
});

test('CA: the lowest CA is dropped wherever it sits', () => {
  near(T({ CA1: 5, CA2: 25, CA3: 20 }).contributions.CA, (22.5 / 25) * 15);
  near(T({ CA1: 25, CA2: 5, CA3: 20 }).contributions.CA, (22.5 / 25) * 15);
  near(T({ CA1: 25, CA2: 20, CA3: 5 }).contributions.CA, (22.5 / 25) * 15);
});

test('CA: ties count the earlier CA, and full marks in two CAs give the full 15', () => {
  assert.deepEqual(T({ CA1: 10, CA2: 10, CA3: 10 }).raw.groups.CA.counted, ['CA1', 'CA2']);
  near(T({ CA1: 25, CA2: 25, CA3: 0 }).contributions.CA, 15);
  near(T({ CA1: 0, CA2: 0, CA3: 0 }).contributions.CA, 0);
});

test('assignment/quiz is out of 10 and attendance/participation out of 5, entered directly', () => {
  const r = T({ AQ: 7.5, ATT: 4 });
  near(r.contributions.AQ, 7.5);
  near(r.contributions.ATT, 4);
  assert.equal(T({ AQ: 11 }).complete, false);
  assert.equal(T({ ATT: 5.5 }).complete, false);
  assert.match(T({ ATT: 6 }).errors[0], /ATT: 6 exceeds maximum 5/);
});

test('theory: internal max is 30 (15 + 10 + 5), final max 100', () => {
  const r = T({ CA1: 25, CA2: 25, CA3: 25, AQ: 10, ATT: 5, ESE: 70 });
  near(r.internal, 30);
  near(r.final, 100);
  assert.equal(r.internal_max, 30);
  assert.equal(r.final_max, 100);
});

test('theory worked example', () => {
  const r = T({ CA1: 22, CA2: 18, CA3: 24, AQ: 8, ATT: 4, ESE: 49 });
  near(r.contributions.CA, 13.8);
  near(r.contributions.AQ, 8);
  near(r.contributions.ATT, 4);
  near(r.contributions.ESE, 49);
  near(r.internal, 25.8);
  near(r.final, 74.8);
});

test('liveGroups shows which CAs count as soon as all three are entered', () => {
  const g = c.liveGroups({ CA1: 18, CA2: 24, CA3: 20 }, THEORY);
  assert.deepEqual(g.CA.counted, ['CA2', 'CA3']);
  assert.deepEqual(g.CA.dropped, ['CA1']);
  near(g.CA.raw, 22);
  near(g.CA.converted, (22 / 25) * 15);
  assert.equal(c.liveGroups({ CA1: 18, CA2: 24, CA3: null }, THEORY).CA, null);
  assert.equal(c.liveGroups({ CA1: 18, CA2: 24, CA3: 26 }, THEORY).CA, null);
  assert.equal(Object.keys(c.liveGroups({}, THEORY)).length, 1, 'only multi-component groups are listed');
});

test('a different board: best 3 of 5 tests as a sum, internal 20 + exam 80, validates and calculates', () => {
  const cfg = { format: 'groups', groups: [
    { code: 'UT', label: 'Unit tests', category: 'internal', contribution: 20, mode: 'best_n', n: 3, components: ['UT1', 'UT2', 'UT3', 'UT4', 'UT5'].map((x) => comp(x, 20)) },
    { code: 'BOARD', label: 'Board exam', category: 'external', contribution: 80, mode: 'average', components: [comp('BOARD', 100)] },
  ] };
  assert.deepEqual(c.validateSchemeConfig(cfg), []);
  const r = c.computeScheme({ UT1: 10, UT2: 20, UT3: 5, UT4: 15, UT5: 18, BOARD: 90 }, cfg, 'theory');
  assert.deepEqual(r.raw.groups.UT.counted, ['UT2', 'UT4', 'UT5']);
  near(r.contributions.UT, (((20 + 15 + 18) / 3) / 20) * 20);
  near(r.contributions.BOARD, 72);
  near(r.internal, r.contributions.UT);
  assert.equal(r.internal_max, 20);
  assert.equal(r.final_max, 100);
  const sum = { format: 'groups', groups: [{ code: 'LAB', label: 'Lab', category: 'internal', contribution: 100, mode: 'sum', components: [comp('R1', 10), comp('R2', 30)] }] };
  assert.deepEqual(c.validateSchemeConfig(sum), []);
  near(c.computeScheme({ R1: 5, R2: 15 }, sum, 'practical').final, 50);
});

test('scheme validation rejects bad configurations', () => {
  const g = (o) => ({ format: 'groups', groups: [{ code: 'A', label: 'A', category: 'internal', contribution: 100, mode: 'average', components: [comp('A1', 10)], ...o }] });
  assert.deepEqual(c.validateSchemeConfig(g({})), []);
  assert.match(c.validateSchemeConfig({ groups: [] })[0], /at least one group/);
  assert.match(c.validateSchemeConfig(g({ contribution: 90 }))[0], /add up to 90/);
  assert.match(c.validateSchemeConfig(g({ mode: 'median' }))[0], /mode must be/);
  assert.match(c.validateSchemeConfig(g({ mode: 'best_n', n: 4, components: [comp('A1', 10), comp('A2', 10)] }))[0], /best n/);
  assert.match(c.validateSchemeConfig(g({ components: [] }))[0], /at least one component/);
  assert.match(c.validateSchemeConfig(g({ components: [comp('A1', 10), comp('A1', 10)] })).join(), /used twice/);
  assert.match(c.validateSchemeConfig(g({ components: [comp('A1', 10), comp('A2', 20)] })).join(), /same maximum/);
  assert.match(c.validateSchemeConfig(g({ components: [comp('a 1', 10)] })).join(), /capital letters/);
  assert.match(c.validateSchemeConfig(g({ components: [comp('A1', 0)] })).join(), /above 0/);
  const clash = { format: 'groups', groups: [
    { code: 'CA', label: 'CA', category: 'internal', contribution: 50, mode: 'average', components: [comp('CA1', 10), comp('CA2', 10)] },
    { code: 'X', label: 'X', category: 'external', contribution: 50, mode: 'average', components: [comp('CA', 10)] }] };
  assert.match(c.validateSchemeConfig(clash).join(), /used twice/);
});

test('theory has only the groups the scheme defines', () => {
  assert.deepEqual(Object.keys(T({}).contributions).sort(), ['AQ', 'ATT', 'CA', 'ESE']);
});

test('practical: PCA averaged out of 40 plus end-sem out of 60', () => {
  const r = c.computeScheme({ PCA1: 30, PCA2: 40, PESE: 45 }, PRACT, 'practical');
  near(r.contributions.PCA, 35);
  near(r.final, 80);
  near(c.computeScheme({ PCA1: 40, PCA2: 40, PESE: 60 }, PRACT, 'practical').final, 100);
  assert.equal(r.internal_max, 40);
});

test('sessional: configurable components weighted to 100', () => {
  const comps = [
    { code: 'ASG', raw_max: 10, contribution_max: 30, score: 8 },
    { code: 'PRJ', raw_max: 50, contribution_max: 50, score: 40 },
    { code: 'ATT', raw_max: 20, contribution_max: 20, score: 20 },
  ];
  const r = c.computeSessional(comps);
  near(r.final, 24 + 40 + 20);
  assert.ok(r.complete);
});

test('sessional weights that do not add up to 100 are rejected', () => {
  const r = c.computeSessional([{ code: 'A', raw_max: 10, contribution_max: 60, score: 5 }]);
  assert.equal(r.complete, false);
  assert.match(r.errors[0], /add up to 60/);
});

test('missing marks never produce a final result, including a missing CA', () => {
  const r = T({ CA1: 10, CA2: null, CA3: 12, AQ: 5, ATT: 3, ESE: 40 });
  assert.equal(r.complete, false);
  assert.deepEqual(r.missing, ['CA2']);
  assert.equal(r.final, undefined);
});

test('negative marks and marks above the maximum are rejected', () => {
  assert.equal(c.checkScore(-1, 25, 'CA1').ok, false);
  assert.equal(c.checkScore(26, 25, 'CA1').ok, false);
  assert.equal(c.checkScore(25, 25, 'CA1').ok, true);
  const r = T({ CA1: 26, CA2: 10, CA3: 10, AQ: 5, ATT: 3, ESE: 10 });
  assert.equal(r.complete, false);
  assert.match(r.errors[0], /exceeds/);
});

test('rounding policy is applied once and is half-up', () => {
  assert.equal(c.roundTo(72.345, 2), 72.35);
  assert.equal(c.roundTo(1.005, 2), 1.01);
  assert.equal(c.roundTo(72.5, 0), 73);
  assert.equal(c.roundTo(null, 2), null);
});

const BANDS = [
  { letter: 'O', min_marks: 90, grade_point: 10, is_pass: true },
  { letter: 'E', min_marks: 80, grade_point: 9, is_pass: true },
  { letter: 'A', min_marks: 70, grade_point: 8, is_pass: true },
  { letter: 'B', min_marks: 60, grade_point: 7, is_pass: true },
  { letter: 'C', min_marks: 50, grade_point: 6, is_pass: true },
  { letter: 'D', min_marks: 40, grade_point: 5, is_pass: true },
  { letter: 'F', min_marks: 0, grade_point: 0, is_pass: false },
];

test('grade and grade point come from configured bands', () => {
  assert.deepEqual(c.gradeFor(73, BANDS, 40), { letter: 'A', grade_point: 8, is_pass: true });
  assert.equal(c.gradeFor(90, BANDS, 40).letter, 'O');
  assert.equal(c.gradeFor(39.99, BANDS, 40).is_pass, false);
  assert.equal(c.gradeFor(null, BANDS), null);
});

test('credit points = credit x grade point; missing credit gives null', () => {
  assert.equal(c.creditPoints(4, 8), 32);
  assert.equal(c.creditPoints(null, 8), null);
});

test('SGPA = sum(credit x gp) / sum(credit)', () => {
  const r = c.computeSgpa([
    { credits: 3, grade_point: 5, result_status: 'pass' },
    { credits: 4, grade_point: 8, result_status: 'pass' },
    { credits: 4, grade_point: 9, result_status: 'pass' },
  ]);
  near(r.total_credits, 11);
  near(r.total_credit_points, 15 + 32 + 36);
  assert.equal(r.sgpa, 7.55);
  assert.equal(r.status, 'pass');
});

test('SGPA with missing credits excludes subject and warns', () => {
  const r = c.computeSgpa([
    { code: 'X1', credits: null, grade_point: 9, result_status: 'pass' },
    { credits: 4, grade_point: 8, result_status: 'pass' },
  ]);
  assert.equal(r.sgpa, 8);
  assert.equal(r.warnings.length, 1);
});

test('SGPA division by zero returns null instead of NaN', () => {
  const r = c.computeSgpa([]);
  assert.equal(r.sgpa, null);
  const r2 = c.computeSgpa([{ credits: 0, grade_point: 8, result_status: 'pass' }]);
  assert.equal(r2.sgpa, null);
});

test('incomplete subject makes semester incomplete, failed subject makes it fail', () => {
  assert.equal(c.computeSgpa([{ credits: 4, grade_point: null, result_status: 'incomplete' }, { credits: 4, grade_point: 8, result_status: 'pass' }]).status, 'incomplete');
  assert.equal(c.computeSgpa([{ credits: 4, grade_point: 0, result_status: 'fail' }, { credits: 4, grade_point: 8, result_status: 'pass' }]).status, 'fail');
});

test('failed subjects can be excluded by configuration', () => {
  const subs = [{ credits: 4, grade_point: 0, result_status: 'fail' }, { credits: 4, grade_point: 8, result_status: 'pass' }];
  assert.equal(c.computeSgpa(subs, { includeFailed: true }).sgpa, 4);
  assert.equal(c.computeSgpa(subs, { includeFailed: false }).sgpa, 8);
});

test('CGPA is credit weighted, not an average of SGPAs', () => {
  const sems = [
    { semester_no: 1, subjects: [{ code: 'A', credits: 2, grade_point: 10, result_status: 'pass', order: 1 }] },
    { semester_no: 2, subjects: [{ code: 'B', credits: 8, grade_point: 6, result_status: 'pass', order: 2 }] },
  ];
  const r = c.computeCgpa(sems);
  assert.equal(r.cgpa, 6.8); // (20+48)/10, a simple average of SGPAs would give 8
});

test('CGPA counts only the latest attempt of a repeated subject', () => {
  const sems = [
    { semester_no: 1, subjects: [{ code: 'A', credits: 4, grade_point: 0, result_status: 'fail', order: 1 }] },
    { semester_no: 3, subjects: [{ code: 'A', credits: 4, grade_point: 6, result_status: 'pass', order: 3 }] },
  ];
  assert.equal(c.computeCgpa(sems).cgpa, 6);
  assert.equal(c.computeCgpa([]).cgpa, null);
});
