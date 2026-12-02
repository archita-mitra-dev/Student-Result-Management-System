import React, { useEffect, useState } from 'react';
import { api, qs } from '../api';
import { ErrorBox, Field, Loading, PageHead, Pager, useAsync, fmtDate, Confirm } from '../components/ui.jsx';

/* ---------- Grading and credits ---------- */
export function Grading() {
  const { loading, data, error, reload } = useAsync(() => api.get('/api/admin/grading'), []);
  const [form, setForm] = useState(null);
  const [err, setErr] = useState(null);
  const [ok, setOk] = useState(false);
  const [confirm, setConfirm] = useState(false);
  useEffect(() => { if (data) setForm({ name: data.name, pass_marks_percent: data.pass_marks_percent, is_placeholder: data.is_placeholder, bands: data.bands.map((b) => ({ ...b })) }); }, [data]);
  if (loading || !form) return <Loading />;
  if (error) return <ErrorBox error={error} />;
  const setBand = (i, k, v) => setForm({ ...form, bands: form.bands.map((b, j) => (j === i ? { ...b, [k]: v } : b)) });
  const save = async (reason) => {
    setErr(null); setOk(false);
    const payload = { ...form, reason, bands: form.bands.map((b) => ({ ...b, min_marks: Number(b.min_marks), grade_point: Number(b.grade_point) })) };
    try { await api.put('/api/admin/grading', payload); setOk(true); reload(); } catch (e) { setErr(e); throw e; }
  };
  return (
    <>
      <PageHead title="Grading and credits" sub="Letter grades, grade points and pass rule. Credits are set per subject offering." />
      {form.is_placeholder && <div className="alert warn">These grading bands are placeholders, not official thresholds. Confirm or replace them with the institution's rules, then untick "Still a placeholder".</div>}
      <ErrorBox error={err} />
      {ok && <div className="alert ok">Grading scheme saved. Results already approved keep the grading scheme used at the time.</div>}
      <section className="panel">
        <div className="fields">
          <Field label="Scheme name" id="gn"><input id="gn" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
          <Field label="Minimum pass marks (percent)" id="gp"><input id="gp" type="number" min="0" max="100" value={form.pass_marks_percent} onChange={(e) => setForm({ ...form, pass_marks_percent: e.target.value })} /></Field>
          <div className="field"><label><input type="checkbox" checked={form.is_placeholder} onChange={(e) => setForm({ ...form, is_placeholder: e.target.checked })} /> Still a placeholder</label></div>
        </div>
      </section>
      <div className="tablewrap"><table>
        <thead><tr><th>Letter</th><th>Minimum marks</th><th>Grade point</th><th>Counts as pass</th><th></th></tr></thead>
        <tbody>
          {form.bands.map((b, i) => (
            <tr key={i}>
              <td><input aria-label="Letter grade" value={b.letter} maxLength={4} style={{ width: 70 }} onChange={(e) => setBand(i, 'letter', e.target.value)} /></td>
              <td><input aria-label="Minimum marks" type="number" value={b.min_marks} style={{ width: 100 }} onChange={(e) => setBand(i, 'min_marks', e.target.value)} /></td>
              <td><input aria-label="Grade point" type="number" step="0.5" value={b.grade_point} style={{ width: 100 }} onChange={(e) => setBand(i, 'grade_point', e.target.value)} /></td>
              <td><input aria-label="Counts as pass" type="checkbox" checked={!!b.is_pass} onChange={(e) => setBand(i, 'is_pass', e.target.checked)} /></td>
              <td><button className="btn secondary small" onClick={() => setForm({ ...form, bands: form.bands.filter((_, j) => j !== i) })}>Remove</button></td>
            </tr>
          ))}
        </tbody>
      </table></div>
      <div className="actions" style={{ marginTop: '.8rem' }}>
        <button className="btn secondary" onClick={() => setForm({ ...form, bands: [...form.bands, { letter: '', min_marks: 0, grade_point: 0, is_pass: true }] })}>Add band</button>
        <button className="btn" onClick={() => setConfirm(true)}>Save grading scheme</button>
      </div>
      {confirm && <Confirm title="Save grading scheme" message="A new grading scheme version becomes active. It applies to results approved from now on." confirmLabel="Save" askReason onConfirm={save} onClose={() => setConfirm(false)} />}
    </>
  );
}

/* ---------- Assessment schemes (Customise) ---------- */
const MODE_LABELS = { average: 'Average of all', best_n: 'Average of the best N', sum: 'Total of all' };
const blankComp = (code = '', label = '', raw_max = '') => ({ code, label, raw_max });
const blankGroup = () => ({ code: '', label: '', category: 'internal', contribution: '', mode: 'average', n: 2, components: [blankComp()] });
const single = (code, label, category, contribution, raw_max) => ({ code, label, category, contribution, mode: 'average', n: 2, components: [blankComp(code, label, raw_max)] });
const PRESETS = {
  makaut_theory: { label: 'MAKAUT theory (29.10.2026)', type: 'theory', groups: [
    { code: 'CA', label: 'Continuous Assessment', category: 'internal', contribution: 15, mode: 'best_n', n: 2, components: [blankComp('CA1', 'Continuous Assessment 1', 25), blankComp('CA2', 'Continuous Assessment 2', 25), blankComp('CA3', 'Continuous Assessment 3', 25)] },
    single('AQ', 'Assignment / Quiz', 'internal', 10, 10), single('ATT', 'Attendance Regularity and Participation', 'internal', 5, 5), single('ESE', 'Theory End-Semester Examination', 'external', 70, 70)] },
  makaut_practical: { label: 'MAKAUT practical', type: 'practical', groups: [
    { code: 'PCA', label: 'Practical Continuous Assessment', category: 'internal', contribution: 40, mode: 'average', n: 2, components: [blankComp('PCA1', 'Practical CA 1', 40), blankComp('PCA2', 'Practical CA 2', 40)] },
    single('PESE', 'Practical End-Semester Examination', 'external', 60, 60)] },
  school: { label: 'School example: best 3 of 4 unit tests (20) + board exam (80)', type: 'theory', groups: [
    { code: 'UT', label: 'Unit tests', category: 'internal', contribution: 20, mode: 'best_n', n: 3, components: [blankComp('UT1', 'Unit test 1', 20), blankComp('UT2', 'Unit test 2', 20), blankComp('UT3', 'Unit test 3', 20), blankComp('UT4', 'Unit test 4', 20)] },
    single('BOARD', 'Board examination', 'external', 80, 100)] },
  blank: { label: 'Blank', type: null, groups: [blankGroup()] },
};
const toForm = (groups) => groups.map((g) => ({ ...g, n: g.n || 2, contribution: String(g.contribution), components: g.components.map((c) => ({ ...c, raw_max: String(c.raw_max) })) }));
const summarise = (cfg) => (cfg && Array.isArray(cfg.groups)
  ? cfg.groups.map((g) => `${g.code} ${g.contribution} (${g.components.length > 1 ? `${g.mode === 'best_n' ? `best ${g.n} of ${g.components.length}` : g.mode === 'sum' ? 'total' : 'average'}: ${g.components.map((c) => `${c.code}/${c.raw_max}`).join(', ')}` : `${g.components[0].code}/${g.components[0].raw_max}`}${g.category === 'external' ? ', external' : ''})`).join('  ·  ')
  : 'Archived scheme (retired rules, kept for old published results)');

export function Schemes() {
  const { loading, data, error, reload } = useAsync(() => api.get('/api/admin/schemes'), []);
  const [type, setType] = useState('theory');
  const [name, setName] = useState('');
  const [groups, setGroups] = useState(null);
  const [applyDrafts, setApplyDrafts] = useState(true);
  const [err, setErr] = useState(null);
  const [confirm, setConfirm] = useState(false);
  const [outcome, setOutcome] = useState(null);
  const current = data && data.rows.find((s) => s.scheme_type === type && s.is_current && Array.isArray(s.config.groups));
  useEffect(() => { if (data && !groups) { const c = data.rows.find((s) => s.scheme_type === 'theory' && s.is_current && Array.isArray(s.config.groups)); setGroups(toForm(c ? c.config.groups : PRESETS.makaut_theory.groups)); } }, [data]);
  if (loading || !groups) return <Loading />;
  if (error) return <ErrorBox error={error} />;
  const loadGroups = (gs, t) => { setGroups(toForm(gs)); if (t) setType(t); setOutcome(null); setErr(null); };
  const setG = (i, patch) => setGroups(groups.map((g, j) => (j === i ? { ...g, ...patch } : g)));
  const setC = (i, k, patch) => setGroups(groups.map((g, j) => (j === i ? { ...g, components: g.components.map((c, m) => (m === k ? { ...c, ...patch } : c)) } : g)));
  const num = (v) => (Number(v) > 0 ? Number(v) : 0);
  const total = groups.reduce((a, g) => a + num(g.contribution), 0);
  const internal = groups.filter((g) => g.category === 'internal').reduce((a, g) => a + num(g.contribution), 0);
  const external = total - internal;
  const payload = () => ({
    scheme_type: type, name: name.trim() || undefined, apply_to_drafts: applyDrafts,
    config: { groups: groups.map((g) => ({ code: g.code.trim().toUpperCase(), label: g.label, category: g.category, contribution: Number(g.contribution), mode: g.mode, ...(g.mode === 'best_n' ? { n: Number(g.n) } : {}),
      components: g.components.map((c) => ({ code: c.code.trim().toUpperCase(), label: c.label, raw_max: Number(c.raw_max) })) })) },
  });
  const save = async (reason) => {
    setErr(null); setOutcome(null);
    try { const r = await api.post('/api/admin/schemes', { ...payload(), reason }); setOutcome(r); reload(); } catch (e) { setErr(e); throw e; }
  };
  return (
    <>
      <PageHead title="Assessment schemes" sub="Define how theory and practical marks are built for your institution or board. Changes become a new version, and faculty and student screens follow the scheme automatically." />
      <div className="tablewrap"><table>
        <thead><tr><th>Type</th><th>Ver.</th><th>Name</th><th>Current</th><th>Structure (weight, rule, component/max)</th><th>Created</th><th></th></tr></thead>
        <tbody>{data.rows.filter((s) => s.scheme_type !== 'sessional').map((s) => (
          <tr key={s.id}><td>{s.scheme_type}</td><td>{s.version}</td><td>{s.name}</td><td>{s.is_current ? 'Yes' : ''}</td><td className="small">{summarise(s.config)}</td><td>{fmtDate(s.created_at)}</td>
            <td>{Array.isArray(s.config.groups) && <button className="btn secondary small" onClick={() => { loadGroups(s.config.groups, s.scheme_type); setName(''); window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' }); }}>Edit as new version</button>}</td></tr>
        ))}</tbody>
      </table></div>

      <section className="panel" style={{ marginTop: '1.1rem' }}>
        <h2>Create a new version</h2>
        <p className="muted small">A scheme is a list of groups. Each group has a weight (its share of the 100 final marks), a category (internal or external), and one or more components. Components are combined by the group rule: average of all, average of the best N (for example the best two of three CAs), or total of all. Weights must add up to 100 because grading bands use a 100 mark scale. Sessional subjects are built per subject by the teacher, so they are not part of a scheme.</p>
        <ErrorBox error={err} />
        <div className="fields">
          <Field label="Scheme type" id="st"><select id="st" value={type} onChange={(e) => { const t = e.target.value; setType(t); const c = data.rows.find((s) => s.scheme_type === t && s.is_current && Array.isArray(s.config.groups)); setGroups(toForm(c ? c.config.groups : [blankGroup()])); setOutcome(null); }}><option value="theory">Theory</option><option value="practical">Practical</option></select></Field>
          <Field label="Version name" id="sn" hint="For example: Theory v3 (2027 regulations)"><input id="sn" value={name} onChange={(e) => setName(e.target.value)} /></Field>
          <Field label="Start from" id="sp"><select id="sp" value="" onChange={(e) => { const p = PRESETS[e.target.value]; if (p) loadGroups(p.groups, p.type); }}><option value="">Choose a template</option>{Object.entries(PRESETS).map(([k, p]) => <option key={k} value={k}>{p.label}</option>)}</select></Field>
        </div>

        {groups.map((g, i) => (
          <div className="panel" key={i} style={{ background: 'transparent' }}>
            <div className="fields">
              <Field label="Group code" id={`gc${i}`}><input id={`gc${i}`} value={g.code} maxLength={12} onChange={(e) => setG(i, { code: e.target.value.toUpperCase() })} /></Field>
              <Field label="Group name" id={`gl${i}`}><input id={`gl${i}`} value={g.label} onChange={(e) => setG(i, { label: e.target.value })} /></Field>
              <Field label="Category" id={`gk${i}`}><select id={`gk${i}`} value={g.category} onChange={(e) => setG(i, { category: e.target.value })}><option value="internal">Internal assessment</option><option value="external">External or end-semester</option></select></Field>
              <Field label="Weight (marks in the final 100)" id={`gw${i}`}><input id={`gw${i}`} type="number" min="0" step="any" value={g.contribution} onChange={(e) => setG(i, { contribution: e.target.value })} /></Field>
              <Field label="How components are combined" id={`gm${i}`}><select id={`gm${i}`} value={g.mode} onChange={(e) => setG(i, { mode: e.target.value })}>{Object.entries(MODE_LABELS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></Field>
              {g.mode === 'best_n' && <Field label="N (how many count)" id={`gn${i}`}><input id={`gn${i}`} type="number" min="1" max={g.components.length} value={g.n} onChange={(e) => setG(i, { n: e.target.value })} /></Field>}
            </div>
            <div className="tablewrap"><table>
              <thead><tr><th>Component code</th><th>Component name</th><th>Maximum marks</th><th></th></tr></thead>
              <tbody>{g.components.map((c, k) => (
                <tr key={k}>
                  <td><input aria-label="Component code" value={c.code} maxLength={12} onChange={(e) => setC(i, k, { code: e.target.value.toUpperCase() })} /></td>
                  <td><input aria-label="Component name" value={c.label} onChange={(e) => setC(i, k, { label: e.target.value })} /></td>
                  <td><input aria-label="Maximum marks" type="number" min="0" step="any" value={c.raw_max} onChange={(e) => setC(i, k, { raw_max: e.target.value })} /></td>
                  <td><button className="btn secondary small" disabled={g.components.length < 2} onClick={() => setG(i, { components: g.components.filter((_, m) => m !== k) })}>Remove</button></td>
                </tr>))}</tbody>
            </table></div>
            <div className="actions" style={{ marginTop: '.6rem' }}>
              <button className="btn secondary small" onClick={() => setG(i, { components: [...g.components, blankComp()] })}>Add component</button>
              <button className="btn secondary small" disabled={groups.length < 2} onClick={() => setGroups(groups.filter((_, j) => j !== i))}>Remove group</button>
            </div>
          </div>
        ))}
        <button className="btn secondary" onClick={() => setGroups([...groups, blankGroup()])}>Add group</button>

        <p className={Math.abs(total - 100) < 1e-9 ? 'hint' : 'alert warn'} style={{ marginTop: '.9rem' }}>
          Weights add up to <strong>{total}</strong> of 100. Internal {internal}, external {external}.
        </p>
        <label style={{ display: 'flex', gap: '.5rem', alignItems: 'center', marginTop: '.6rem' }}>
          <input type="checkbox" checked={applyDrafts} onChange={(e) => setApplyDrafts(e.target.checked)} />
          Also apply to every draft {type} offering now (their marks table changes straight away; marks of components that no longer exist are deleted)
        </label>
        <p className="hint">Offerings that are submitted, approved, published or locked keep the version they were created with. New offerings use the newest version unless another one is chosen.</p>
        <div className="actions" style={{ marginTop: '.8rem' }}><button className="btn" disabled={Math.abs(total - 100) > 1e-9} onClick={() => setConfirm(true)}>Create version{applyDrafts ? ' and apply to drafts' : ''}</button></div>
        {outcome && (
          <div className="alert ok" role="status" style={{ marginTop: '.8rem' }}>
            Version {outcome.version} created and now current.
            {applyDrafts && ` ${outcome.applied.length} draft offering(s) updated${outcome.marks_removed ? `, ${outcome.marks_removed} saved mark(s) of removed components deleted` : ''}.`}
            {outcome.skipped.length > 0 && <ul>{outcome.skipped.map((x) => <li key={x.offering_id}>{x.subject_code} was not changed: {x.reason}</li>)}</ul>}
          </div>
        )}
      </section>
      {confirm && <Confirm title="Create scheme version" message={`The new version becomes current for ${type} subjects.${applyDrafts ? ' Draft offerings are updated now and marks of removed components are deleted.' : ' Existing offerings are not changed.'}`} confirmLabel="Create" askReason onConfirm={save} onClose={() => setConfirm(false)} />}
    </>
  );
}

/* ---------- Settings ---------- */
const SETTING_LABELS = {
  institution_name: ['College or institution name', 'text'], university_name: ['University name', 'text'],
  university_former_name: ['University former name (only if officially applicable)', 'text'], exam_name: ['Examination name on grade cards', 'text'],
  exam_session: ['Examination session', 'text'], rounding_decimals: ['Decimal places for final marks (0 to 4)', 'number'],
  include_failed_in_sgpa: ['Include failed subjects in SGPA and CGPA', 'bool'], cgpa_to_percentage_factor: ['Percentage per CGPA point (leave empty for none)', 'number'],
  show_ygpa: ['Show YGPA line (awaiting configuration)', 'bool'], mar_enabled: ['Show MAR line (awaiting configuration)', 'bool'],
};

export function Settings() {
  const { loading, data, error, reload } = useAsync(() => api.get('/api/admin/settings'), []);
  const [vals, setVals] = useState(null);
  const [err, setErr] = useState(null);
  const [ok, setOk] = useState(false);
  useEffect(() => { if (data) setVals(Object.fromEntries(data.rows.map((r) => [r.key, r.value]))); }, [data]);
  if (loading || !vals) return <Loading />;
  if (error) return <ErrorBox error={error} />;
  const save = async (e) => {
    e.preventDefault(); setErr(null); setOk(false);
    const out = {};
    for (const [k, [, type]] of Object.entries(SETTING_LABELS)) {
      let v = vals[k];
      if (type === 'number') v = v === '' || v === null ? null : Number(v);
      if (type === 'text' && (v === '' || v === undefined)) v = k === 'university_former_name' ? null : '';
      out[k] = v;
    }
    try { await api.put('/api/admin/settings', out); setOk(true); reload(); } catch (x) { setErr(x); }
  };
  return (
    <>
      <PageHead title="Institution settings" sub="Institution and university names, examination title and rounding rules. Shown on grade cards and used by the calculation rules." />
      <form className="panel" onSubmit={save}>
        <ErrorBox error={err} />
        {ok && <div className="alert ok">Settings saved.</div>}
        <div className="fields">
          {Object.entries(SETTING_LABELS).map(([k, [label, type]]) => (
            <Field key={k} id={k} label={label}>
              {type === 'bool'
                ? <select id={k} value={vals[k] ? 'yes' : 'no'} onChange={(e) => setVals({ ...vals, [k]: e.target.value === 'yes' })}><option value="yes">Yes</option><option value="no">No</option></select>
                : <input id={k} type={type === 'number' ? 'number' : 'text'} step="any" value={vals[k] ?? ''} onChange={(e) => setVals({ ...vals, [k]: e.target.value })} />}
            </Field>
          ))}
        </div>
        <button className="btn" style={{ marginTop: '1rem' }}>Save settings</button>
      </form>
    </>
  );
}

/* ---------- Audit log ---------- */
export function Audit() {
  const [f, setF] = useState({ entity_type: '', action: '', actor: '' });
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState(null);
  const limit = 25;
  const { loading, data, error } = useAsync(() => api.get(`/api/admin/audit${qs({ ...f, page, limit })}`), [f.entity_type, f.action, f.actor, page]);
  return (
    <>
      <PageHead title="Audit log" sub="Marks, grades, scheme changes, publication, locking and administrative actions." />
      <div className="fields panel">
        <Field label="Entity type" id="e"><input id="e" value={f.entity_type} onChange={(e) => { setPage(1); setF({ ...f, entity_type: e.target.value }); }} placeholder="subject_offering" /></Field>
        <Field label="Action starts with" id="a"><input id="a" value={f.action} onChange={(e) => { setPage(1); setF({ ...f, action: e.target.value }); }} placeholder="offering." /></Field>
        <Field label="Actor" id="c"><input id="c" value={f.actor} onChange={(e) => { setPage(1); setF({ ...f, actor: e.target.value }); }} /></Field>
      </div>
      <ErrorBox error={error} />
      {loading ? <Loading /> : data && (
        <>
          <div className="tablewrap"><table>
            <thead><tr><th>When</th><th>Actor</th><th>Action</th><th>Record</th><th>Reason</th><th></th></tr></thead>
            <tbody>{data.rows.map((r) => (
              <React.Fragment key={r.id}>
                <tr><td className="nowrap">{fmtDate(r.created_at)}</td><td>{r.actor_name}</td><td>{r.action}</td><td>{r.entity_type} {r.entity_id}</td><td>{r.reason}</td>
                  <td><button className="btn secondary small" onClick={() => setOpen(open === r.id ? null : r.id)}>{open === r.id ? 'Hide' : 'Details'}</button></td></tr>
                {open === r.id && <tr><td colSpan={6}><div className="cols"><div><b className="small">Old value</b><pre className="json">{JSON.stringify(r.old_value, null, 2)}</pre></div><div><b className="small">New value</b><pre className="json">{JSON.stringify(r.new_value, null, 2)}</pre></div></div></td></tr>}
              </React.Fragment>
            ))}</tbody>
          </table></div>
          <Pager page={page} limit={limit} total={data.total} onPage={setPage} />
        </>
      )}
    </>
  );
}
