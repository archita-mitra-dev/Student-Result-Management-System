import React, { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth.jsx';
import { api } from '../api';
import { ErrorBox, Field, PageHead, useAsync } from '../components/ui.jsx';

export function Login() {
  const { user, login } = useAuth();
  const nav = useNavigate();
  const [id, setId] = useState('');
  const [pw, setPw] = useState('');
  const [err, setErr] = useState(null);
  const [busy, setBusy] = useState(false);
  const setup = useAsync(() => api.get('/api/auth/setup-status').catch(() => ({ needs_setup: false })), []);
  if (user) return <Navigate to="/" replace />;
  const submit = async (e) => {
    e.preventDefault(); setErr(null); setBusy(true);
    try { await login(id, pw); nav('/'); } catch (x) { setErr(x); } finally { setBusy(false); }
  };
  return (
    <div className="loginwrap">
      <form className="loginbox" onSubmit={submit} noValidate>
        <h1>Gradely</h1>
        <p className="muted">Sign in to your results workspace. Students, faculty and administrators use the same page.</p>
        <ErrorBox error={err} />
        <Field label="User ID" id="uid"><input id="uid" autoComplete="username" value={id} onChange={(e) => setId(e.target.value)} autoFocus required /></Field>
        <Field label="Password" id="pw"><input id="pw" type="password" autoComplete="current-password" value={pw} onChange={(e) => setPw(e.target.value)} required /></Field>
        <button className="btn" disabled={busy || !id || !pw}>{busy ? 'Signing in...' : 'Sign in'}</button>
        {setup.data && setup.data.needs_setup && <p className="small" style={{ marginTop: '1rem' }}><Link to="/setup">Set up the first administrator</Link></p>}
        <p className="legal">By signing in you accept the <Link to="/terms">Terms of Service</Link> and the <Link to="/privacy">Privacy Policy</Link>.</p>
      </form>
    </div>
  );
}

export function Landing() {
  return (
    <div className="landing">
      <header className="landing-nav">
        <Link className="landing-brand" to="/" aria-label="Gradely home">
          <span className="landing-brand-mark" aria-hidden="true">G</span>
          <span>Gradely<small>Student Results</small></span>
        </Link>
        <nav className="landing-nav-links" aria-label="Main navigation">
          <a href="#features">Features</a>
          <a href="#workflow">How it works</a>
          <Link className="landing-signin" to="/login">Sign in <span aria-hidden="true">↗</span></Link>
        </nav>
      </header>

      <main>
        <section className="landing-hero">
          <div className="landing-hero-copy">
            <p className="landing-eyebrow"><span /> A clearer view of academic progress</p>
            <h1>Results that make<br />progress <em>visible.</em></h1>
            <p className="landing-lede">One thoughtful place for students to follow results, faculty to manage assessments, and administrators to publish with confidence.</p>
            <div className="landing-actions">
              <Link className="landing-primary" to="/login">Enter the portal <span aria-hidden="true">→</span></Link>
              <a className="landing-text-link" href="#features">Explore the platform <span aria-hidden="true">↓</span></a>
            </div>
            <div className="landing-audience">
              <span className="landing-audience-icon" aria-hidden="true">✳</span>
              <span>Designed around the people behind every result.</span>
            </div>
          </div>

          <div className="landing-visual" aria-label="Illustrative student results dashboard preview">
            <div className="landing-orbit landing-orbit-one" />
            <div className="landing-orbit landing-orbit-two" />
            <div className="landing-note landing-note-top"><span>✦</span> A semester at a glance</div>
            <div className="landing-report">
              <div className="landing-report-head">
                <span className="landing-report-seal" aria-hidden="true">G</span>
                <span><b>ACADEMIC RECORD</b><small>STUDENT DASHBOARD · PREVIEW</small></span>
                <span className="landing-report-menu" aria-hidden="true">···</span>
              </div>
              <div className="landing-report-summary">
                <div><small>SEMESTER PERFORMANCE</small><strong>8.42 <i>/ 10</i></strong><span className="landing-positive">↗ Progress at a glance</span></div>
                <div className="landing-mini-chart" aria-hidden="true">
                  <span style={{ height: '34%' }} /><span style={{ height: '48%' }} /><span style={{ height: '42%' }} /><span style={{ height: '66%' }} /><span style={{ height: '58%' }} /><span style={{ height: '82%' }} /><span style={{ height: '72%' }} />
                </div>
              </div>
              <div className="landing-report-label"><span>SUBJECT</span><span>GRADE</span></div>
              <div className="landing-subject"><span><i className="landing-subject-dot" /> Applied Mathematics</span><b>O</b></div>
              <div className="landing-subject"><span><i className="landing-subject-dot sage" /> Digital Systems</span><b>A+</b></div>
              <div className="landing-subject"><span><i className="landing-subject-dot gold" /> Communication Skills</span><b>A</b></div>
              <div className="landing-report-foot"><span><i /> Published result</span><span>Illustrative preview</span></div>
            </div>
            <div className="landing-note landing-note-bottom"><span className="landing-check">✓</span> Clear. Considered. Connected.</div>
          </div>
        </section>

        <section className="landing-ribbon" aria-label="Built for academic teams">
          <span>ONE CONNECTED WORKSPACE</span><i /><span>STUDENTS</span><i /><span>FACULTY</span><i /><span>ADMINISTRATORS</span><i /><span>WEB &amp; DESKTOP</span>
        </section>

        <section className="landing-features" id="features">
          <div className="landing-section-heading">
            <p className="landing-eyebrow">THE RIGHT DETAILS, IN THE RIGHT HANDS</p>
            <h2>Academic results,<br /><em>without the runaround.</em></h2>
            <p>Purpose-built tools bring the result journey together—from assessment entry to a student’s published grade card.</p>
          </div>
          <div className="landing-feature-grid">
            <article className="landing-feature">
              <span className="landing-feature-icon" aria-hidden="true">↗</span>
              <span className="landing-feature-number">01 / STUDENTS</span>
              <h3>Your progress, in focus.</h3>
              <p>Find published semester results, explore grade cards, and follow your academic history in one place.</p>
              <Link to="/login">Student sign in <span aria-hidden="true">→</span></Link>
            </article>
            <article className="landing-feature">
              <span className="landing-feature-icon landing-feature-icon-olive" aria-hidden="true">✎</span>
              <span className="landing-feature-number">02 / FACULTY</span>
              <h3>Assessment, made clearer.</h3>
              <p>Work with assigned subjects, enter marks, review submissions, and see reports for your courses.</p>
              <Link to="/login">Faculty sign in <span aria-hidden="true">→</span></Link>
            </article>
            <article className="landing-feature">
              <span className="landing-feature-icon landing-feature-icon-gold" aria-hidden="true">⌘</span>
              <span className="landing-feature-number">03 / ADMINISTRATION</span>
              <h3>Every step accounted for.</h3>
              <p>Manage academic setup and grading, then review, approve, and publish results with an audit trail.</p>
              <Link to="/login">Administrator sign in <span aria-hidden="true">→</span></Link>
            </article>
          </div>
        </section>

        <section className="landing-workflow" id="workflow">
          <div>
            <p className="landing-eyebrow">FROM MARKS TO MOMENTUM</p>
            <h2>A considered path<br />to every result.</h2>
          </div>
          <div className="landing-steps">
            <div><span>01</span><p><b>Assess</b><small>Faculty enter and review assessment marks.</small></p></div>
            <div><span>02</span><p><b>Review</b><small>Results move through approval before publishing.</small></p></div>
            <div><span>03</span><p><b>Understand</b><small>Students see published results and grade cards.</small></p></div>
          </div>
        </section>
      </main>

      <footer className="landing-footer">
        <Link className="landing-brand" to="/">
          <span className="landing-brand-mark" aria-hidden="true">G</span>
          <span>Gradely<small>Student Results</small></span>
        </Link>
        <p>Academic progress, thoughtfully presented.</p>
        <div><Link to="/terms">Terms</Link><Link to="/privacy">Privacy</Link><Link to="/login">Sign in ↗</Link></div>
      </footer>
    </div>
  );
}

export function Setup() {
  const [f, setF] = useState({ token: '', login_id: '', full_name: '', password: '' });
  const [err, setErr] = useState(null);
  const [done, setDone] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const submit = async (e) => {
    e.preventDefault(); setErr(null);
    try { await api.post('/api/auth/setup', f); setDone(true); } catch (x) { setErr(x); }
  };
  return (
    <div className="loginwrap">
      <form className="loginbox" onSubmit={submit}>
        <h1>First administrator</h1>
        {done ? <><div className="alert ok">Administrator created. Remove SETUP_TOKEN from the server settings now.</div><Link className="btn" to="/login">Go to sign in</Link></> : (
          <>
            <p className="muted">This page works only while no administrator exists and the server has a setup token configured.</p>
            <ErrorBox error={err} />
            <Field label="Setup token" id="t"><input id="t" type="password" value={f.token} onChange={set('token')} required /></Field>
            <Field label="Login ID" id="l"><input id="l" value={f.login_id} onChange={set('login_id')} required /></Field>
            <Field label="Full name" id="n"><input id="n" value={f.full_name} onChange={set('full_name')} required /></Field>
            <Field label="Password" id="p" hint="At least 8 characters"><input id="p" type="password" value={f.password} onChange={set('password')} required /></Field>
            <button className="btn">Create administrator</button>
          </>
        )}
      </form>
    </div>
  );
}

const Legal = ({ title, children }) => (
  <div className="loginwrap" style={{ alignItems: 'start' }}>
    <div className="loginbox" style={{ width: 'min(720px,100%)' }}>
      <h1>{title}</h1>
      <div className="alert warn">Placeholder text. The institution must review and complete this page before real use. It makes no legal or compliance claims.</div>
      {children}
      <p><Link to="/login">Back</Link></p>
    </div>
  </div>
);

export const Terms = () => (
  <Legal title="Terms of Service">
    <h3>Purpose</h3><p>This system lets students view published academic results and lets authorized staff enter and manage assessment marks.</p>
    <h3>Accounts</h3><p>Accounts are issued by the institution. Keep your password private. You are responsible for activity under your account.</p>
    <h3>Accuracy of results</h3><p>Results shown here are generated from marks recorded by the institution. Grade cards generated by this application are unsigned and are not officially certified documents.</p>
    <h3>Acceptable use</h3><p>Do not attempt to view or change records you are not authorized to access. All changes to marks are logged.</p>
    <h3>To be completed by the institution</h3><p>Governing rules, grievance procedure and contact details.</p>
  </Legal>
);

export const Privacy = () => (
  <Legal title="Privacy Policy">
    <h3>What is stored</h3><p>Name, identifiers such as roll and registration numbers, department and course, assessment marks, grades and an audit trail of changes.</p>
    <h3>Who can see it</h3><p>Students see only their own records. Faculty see students of subjects assigned to them. Administrators manage all records.</p>
    <h3>Security</h3><p>Passwords are stored as salted hashes. Access is controlled on the server by role.</p>
    <h3>To be completed by the institution</h3><p>Retention period, data protection officer, request procedure and legal basis.</p>
  </Legal>
);

export function Account() {
  const [f, setF] = useState({ current_password: '', new_password: '' });
  const [err, setErr] = useState(null);
  const [ok, setOk] = useState(false);
  const submit = async (e) => {
    e.preventDefault(); setErr(null); setOk(false);
    try { await api.post('/api/auth/change-password', f); setOk(true); setF({ current_password: '', new_password: '' }); } catch (x) { setErr(x); }
  };
  return (
    <>
      <PageHead title="Change password" />
      <form className="panel" style={{ maxWidth: 420 }} onSubmit={submit}>
        <ErrorBox error={err} />
        {ok && <div className="alert ok">Password changed.</div>}
        <Field label="Current password" id="c"><input id="c" type="password" autoComplete="current-password" value={f.current_password} onChange={(e) => setF({ ...f, current_password: e.target.value })} required /></Field>
        <Field label="New password" id="n" hint="At least 8 characters"><input id="n" type="password" autoComplete="new-password" value={f.new_password} onChange={(e) => setF({ ...f, new_password: e.target.value })} required /></Field>
        <button className="btn">Change password</button>
      </form>
    </>
  );
}
