// Pure calculation engine. No database access, so every rule can be unit tested.
// Raw marks and converted contributions are always kept separate.

class MarkError extends Error {}

function roundTo(value, decimals) {
  if (value === null || value === undefined || Number.isNaN(value)) return null;
  const d = Math.max(0, decimals | 0);
  return Number(Math.round(Number(value + 'e' + d)) + 'e-' + d);
}

const isMissing = (v) => v === null || v === undefined || v === '';

// Returns { ok, missing, error }.
function checkScore(score, max, label) {
  if (isMissing(score)) return { ok: false, missing: true };
  const n = Number(score);
  if (!Number.isFinite(n)) return { ok: false, error: `${label}: not a number` };
  if (n < 0) return { ok: false, error: `${label}: marks cannot be negative` };
  if (n > Number(max)) return { ok: false, error: `${label}: ${n} exceeds maximum ${max}` };
  return { ok: true, value: n };
}

function scale(score, rawMax, contribution) {
  return (score / rawMax) * contribution;
}

// ---------------------------------------------------------------------------
// Configurable assessment schemes (theory and practical).
//
// A scheme is data, not code. It is a list of groups; each group has a weight (contribution) and one or
// more components. How a group turns its components into marks is its `mode`:
//   average : every component counts, as the average of score / raw_max
//   best_n  : only the best `n` components count (average of the best n)
//   sum     : total score over total raw maximum
// group marks = fraction x group contribution. Groups whose category is "internal" add up to the internal
// total, "external" groups only add to the final total. Group contributions must add up to 100 because
// grading bands are defined on a 100 mark scale.
//
// {
//   "format": "groups",
//   "groups": [
//     { "code": "CA", "label": "Continuous Assessment", "category": "internal", "contribution": 15,
//       "mode": "best_n", "n": 2,
//       "components": [ { "code": "CA1", "label": "Continuous Assessment 1", "raw_max": 25 }, ... ] },
//     ...
//   ]
// }
// ---------------------------------------------------------------------------
const MODES = ['average', 'best_n', 'sum'];
const CATEGORIES = ['internal', 'external'];
const CODE_RE = /^[A-Z0-9_]{1,12}$/;

function modeText(g) {
  const n = g.components.length;
  if (n === 1) return 'entered directly';
  if (g.mode === 'best_n') return `average of the best ${g.n} of ${n}`;
  if (g.mode === 'sum') return 'total of all';
  return 'average of all';
}

// Returns a list of problems (empty when the configuration is valid).
function validateSchemeConfig(cfg) {
  const problems = [];
  if (!cfg || !Array.isArray(cfg.groups) || !cfg.groups.length) return ['The scheme needs at least one group'];
  if (cfg.groups.length > 20) problems.push('A scheme can have at most 20 groups');
  const groupCodes = new Set();
  const compCodes = new Set();
  const rowCodes = new Set();
  let total = 0;
  const claimRow = (code, where) => {
    if (rowCodes.has(code)) problems.push(`${where}: the code ${code} is used twice (component and group codes must not clash)`);
    rowCodes.add(code);
  };
  cfg.groups.forEach((g, gi) => {
    const where = `Group ${gi + 1}`;
    if (!g || typeof g !== 'object') return problems.push(`${where} is not valid`);
    const gcode = String(g.code || '');
    if (!CODE_RE.test(gcode)) problems.push(`${where}: code must be 1 to 12 capital letters, digits or underscores`);
    if (groupCodes.has(gcode)) problems.push(`${where}: the group code ${gcode} is used twice`);
    groupCodes.add(gcode);
    if (!String(g.label || '').trim() || String(g.label).length > 80) problems.push(`${where} (${gcode}): a label is required`);
    if (!CATEGORIES.includes(g.category)) problems.push(`${where} (${gcode}): category must be internal or external`);
    const w = Number(g.contribution);
    if (!(w > 0) || w > 100) problems.push(`${where} (${gcode}): contribution must be above 0 and at most 100`);
    else total += w;
    if (!MODES.includes(g.mode)) problems.push(`${where} (${gcode}): mode must be one of ${MODES.join(', ')}`);
    const comps = Array.isArray(g.components) ? g.components : [];
    if (!comps.length) return problems.push(`${where} (${gcode}): add at least one component`);
    if (comps.length > 12) problems.push(`${where} (${gcode}): at most 12 components`);
    if (g.mode === 'best_n') {
      const n = Number(g.n);
      if (!Number.isInteger(n) || n < 1 || n > comps.length) problems.push(`${where} (${gcode}): "best n" needs a whole number from 1 to ${comps.length}`);
    }
    comps.forEach((c, ci) => {
      const cw = `${where} (${gcode}), component ${ci + 1}`;
      const ccode = String((c && c.code) || '');
      if (!CODE_RE.test(ccode)) problems.push(`${cw}: code must be 1 to 12 capital letters, digits or underscores`);
      if (compCodes.has(ccode)) problems.push(`${cw}: the component code ${ccode} is used twice`);
      compCodes.add(ccode);
      if (!String((c && c.label) || '').trim() || String(c.label).length > 80) problems.push(`${cw} (${ccode}): a label is required`);
      if (!(Number(c && c.raw_max) > 0) || Number(c.raw_max) > 10000) problems.push(`${cw} (${ccode}): maximum marks must be above 0`);
      if (comps.length === 1 && ccode === gcode) return claimRow(ccode, cw);
      claimRow(ccode, cw);
    });
    if (comps.length > 1) claimRow(gcode, where);
    if ((g.mode === 'average' || g.mode === 'best_n') && comps.length > 1 && new Set(comps.map((c) => Number(c.raw_max))).size > 1) {
      problems.push(`${where} (${gcode}): components averaged together must have the same maximum marks`);
    }
  });
  if (Math.abs(total - 100) > 1e-9 && !problems.length) problems.push(`Group contributions add up to ${total}, they must add up to 100 (grading bands use a 100 mark scale)`);
  return problems;
}

// Marks of one group from its component scores (all components present and valid).
function groupMath(g, vals) {
  const comps = g.components;
  if (g.mode === 'sum' && comps.length > 1) {
    const raw = comps.reduce((a, c) => a + vals[c.code], 0);
    const max = comps.reduce((a, c) => a + Number(c.raw_max), 0);
    return { counted: comps.map((c) => c.code), dropped: [], raw, raw_max: max, fraction: raw / max };
  }
  const items = comps.map((c) => ({ code: c.code, frac: vals[c.code] / Number(c.raw_max) }));
  // Stable sort: on a tie the earlier component is the one that is counted.
  const chosen = g.mode === 'best_n' ? [...items].sort((x, y) => y.frac - x.frac).slice(0, Number(g.n)) : items;
  const fraction = chosen.reduce((a, x) => a + x.frac, 0) / chosen.length;
  const counted = comps.map((c) => c.code).filter((code) => chosen.some((x) => x.code === code));
  return { counted, dropped: comps.map((c) => c.code).filter((code) => !counted.includes(code)), raw: fraction * Number(comps[0].raw_max), raw_max: Number(comps[0].raw_max), fraction };
}

// Live per-group view for the marks table: available for a group as soon as all of its components are valid,
// even while other marks are still missing. Only groups with more than one component are returned.
function liveGroups(scores, cfg) {
  const out = {};
  for (const g of cfg.groups) {
    if (g.components.length < 2) continue;
    const vals = {};
    let ok = true;
    for (const c of g.components) {
      const r = checkScore(scores[c.code], c.raw_max, c.code);
      if (!r.ok) { ok = false; break; }
      vals[c.code] = r.value;
    }
    if (!ok) { out[g.code] = null; continue; }
    const m = groupMath(g, vals);
    out[g.code] = { counted: m.counted, dropped: m.dropped, raw: m.raw, raw_max: m.raw_max, converted: m.fraction * Number(g.contribution) };
  }
  return out;
}

// Calculates theory or practical marks from any valid scheme configuration.
// scores: { <component code>: number|null }
function computeScheme(scores, cfg, type) {
  const missing = [];
  const errors = [];
  const vals = {};
  for (const g of cfg.groups) {
    for (const c of g.components) {
      const r = checkScore(scores[c.code], c.raw_max, c.code);
      if (r.missing) missing.push(c.code);
      else if (!r.ok) errors.push(r.error);
      else vals[c.code] = r.value;
    }
  }
  const sumOf = (cat) => cfg.groups.filter((g) => !cat || g.category === cat).reduce((a, g) => a + Number(g.contribution), 0);
  const base = { type, missing, errors, internal_max: sumOf('internal'), final_max: sumOf() };
  if (missing.length || errors.length) return { ...base, complete: false };
  const contributions = {};
  const groups = {};
  let internal = 0;
  let final = 0;
  for (const g of cfg.groups) {
    const m = groupMath(g, vals);
    groups[g.code] = { counted: m.counted, dropped: m.dropped, raw: m.raw, raw_max: m.raw_max };
    contributions[g.code] = m.fraction * Number(g.contribution);
    final += contributions[g.code];
    if (g.category === 'internal') internal += contributions[g.code];
  }
  return { ...base, complete: true, raw: { ...vals, groups }, contributions, internal, final };
}

// components: [{ code, label, raw_max, contribution_max, score }]
function computeSessional(components) {
  const errors = [];
  const missing = [];
  if (!components.length) errors.push('No sessional components are defined');
  const weightSum = components.reduce((a, c) => a + Number(c.contribution_max), 0);
  if (components.length && Math.abs(weightSum - 100) > 1e-9) errors.push(`Component weights add up to ${weightSum}, they must add up to 100`);
  const contributions = {};
  const raw = {};
  let total = 0;
  for (const c of components) {
    const r = checkScore(c.score, c.raw_max, c.code);
    if (r.missing) missing.push(c.code);
    else if (!r.ok) errors.push(r.error);
    else {
      raw[c.code] = r.value;
      contributions[c.code] = scale(r.value, Number(c.raw_max), Number(c.contribution_max));
      total += contributions[c.code];
    }
  }
  const base = { type: 'sessional', missing, errors, internal_max: 100, final_max: 100 };
  if (missing.length || errors.length) return { ...base, complete: false };
  return { ...base, complete: true, raw, contributions, internal: total, final: total };
}

// bands: [{letter,min_marks,grade_point,is_pass}] any order. passPercent from the grading scheme.
function gradeFor(finalMarks, bands, passPercent = 0) {
  if (finalMarks === null || finalMarks === undefined) return null;
  const sorted = [...bands].sort((a, b) => Number(b.min_marks) - Number(a.min_marks));
  const band = sorted.find((b) => finalMarks >= Number(b.min_marks));
  if (!band) return null;
  return {
    letter: band.letter,
    grade_point: Number(band.grade_point),
    is_pass: !!band.is_pass && finalMarks >= Number(passPercent),
  };
}

function creditPoints(credits, gradePoint) {
  if (isMissing(credits) || isMissing(gradePoint)) return null;
  return Number(credits) * Number(gradePoint);
}

// subjects: [{ credits, grade_point, result_status }]
// opts: { includeFailed: bool, decimals }
function computeSgpa(subjects, opts = {}) {
  const includeFailed = opts.includeFailed !== false;
  const decimals = opts.decimals ?? 2;
  const warnings = [];
  let credits = 0;
  let points = 0;
  let counted = 0;
  let anyFail = false;
  let anyIncomplete = false;
  for (const s of subjects) {
    if (s.result_status === 'incomplete' || isMissing(s.grade_point)) { anyIncomplete = true; continue; }
    if (s.result_status === 'fail') anyFail = true;
    if (isMissing(s.credits) || Number(s.credits) <= 0) {
      warnings.push(`${s.code || 'A subject'} has no credits configured and is excluded`);
      continue;
    }
    if (s.result_status === 'fail' && !includeFailed) continue;
    credits += Number(s.credits);
    points += Number(s.credits) * Number(s.grade_point);
    counted += 1;
  }
  const status = anyIncomplete ? 'incomplete' : anyFail ? 'fail' : 'pass';
  const sgpa = credits > 0 ? roundTo(points / credits, decimals) : null;
  if (credits === 0) warnings.push('Total credits are zero, SGPA is not available');
  return { total_credits: credits, total_credit_points: points, sgpa, status, subjects_counted: counted, warnings };
}

// semesters: [{ semester_no, subjects:[{code, credits, grade_point, result_status, order}] }]
// Repeated subjects: only the latest attempt (highest order) counts toward CGPA.
function computeCgpa(semesters, opts = {}) {
  const includeFailed = opts.includeFailed !== false;
  const decimals = opts.decimals ?? 2;
  const latest = new Map();
  for (const sem of semesters) {
    for (const s of sem.subjects) {
      if (s.result_status === 'incomplete' || isMissing(s.grade_point)) continue;
      const prev = latest.get(s.code);
      if (!prev || (s.order ?? 0) >= (prev.order ?? 0)) latest.set(s.code, s);
    }
  }
  let credits = 0;
  let points = 0;
  for (const s of latest.values()) {
    if (isMissing(s.credits) || Number(s.credits) <= 0) continue;
    if (s.result_status === 'fail' && !includeFailed) continue;
    credits += Number(s.credits);
    points += Number(s.credits) * Number(s.grade_point);
  }
  return { total_credits: credits, total_credit_points: points, cgpa: credits > 0 ? roundTo(points / credits, decimals) : null };
}

module.exports = {
  MarkError, roundTo, checkScore, computeScheme, validateSchemeConfig, liveGroups, modeText, MODES, CATEGORIES, computeSessional,
  gradeFor, creditPoints, computeSgpa, computeCgpa, isMissing,
};
