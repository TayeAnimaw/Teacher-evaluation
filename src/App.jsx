import PoweredBy from './PoweredBy'
import { usePaged, Pager } from './Pager'
import { Fragment, createContext, useContext, useEffect, useState } from 'react'
import { StoreProvider, useStore } from './store'
import LettersPage from './Letters'
import Home from './Home'
import {
  CRITERIA_TYPES, RATING_LABELS, ROLE_LABEL, SEMESTERS, WEIGHTS, YEARS, avg, gradeLabel, isCounted,
} from './data'
import './index.css'

const STAFF_ROLES = Object.entries(ROLE_LABEL).filter(([k]) => k !== 'student')
const mean = (arr) => (arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : 0)
// Combine the three sources for one trainer. Missing sources are left out and the
// remaining weights are re-scaled so the overall score is still out of 5.
function trainerScores(id, { studentEvals, deptEvals, selfEvals }) {
  const src = {
    student: studentEvals.filter((e) => e.trainerId === id),
    dept: deptEvals.filter((e) => e.trainerId === id),
    self: selfEvals.filter((e) => e.trainerId === id && e.status === 'approved'),
  }
  const out = {}
  let wsum = 0, total = 0
  for (const k of ['student', 'dept', 'self']) {
    const v = mean(src[k].map((e) => avg(e.ratings)))
    out[k] = { v, n: src[k].length, w: WEIGHTS[k] }
    if (v) { wsum += WEIGHTS[k]; total += v * WEIGHTS[k] }
  }
  out.overall = wsum ? total / wsum : 0
  out.covered = wsum
  return out
}

const empLabel = (v) => (v === 'Fulltime' ? 'Full-time' : v || '—')
const hit = (q, ...parts) => !q.trim() || parts.flat().join(' ').toLowerCase().includes(q.trim().toLowerCase())

function Search({ value, onChange, placeholder = 'Search…' }) {
  return (
    <label className="search-box">
      <Icon name="search" size={16} />
      <input type="search" placeholder={placeholder} value={value} onChange={(e) => onChange(e.target.value)} aria-label={placeholder} />
    </label>
  )
}

// Compact labelled dropdown: "Department  All ▾". Pass noAll to hide the "All" choice.
function Pick({ value, onChange, label, options, noAll = false }) {
  return (
    <label className={'pick' + (value && !noAll ? ' set' : '')}>
      <span>{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value)} aria-label={label}>
        {!noAll && <option value="">All</option>}
        {options.map((o) => { const [v, l] = Array.isArray(o) ? o : [o, o]; return <option key={v} value={v}>{l}</option> })}
      </select>
    </label>
  )
}

const Period = ({ year, setYear, sem, setSem }) => (
  <>
    <Pick value={year} onChange={setYear} label="Year" options={YEARS} />
    <Pick value={sem} onChange={setSem} label="Semester" options={SEMESTERS} />
  </>
)

const ClearBtn = ({ active, onClick }) => active ? <button type="button" className="clear-filters" onClick={onClick}>× Clear</button> : null

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text)
  } catch {
    // Fallback for browsers/pages where the async clipboard API is unavailable.
    const ta = Object.assign(document.createElement('textarea'), { value: text })
    ta.style.position = 'fixed'; ta.style.opacity = '0'
    document.body.appendChild(ta); ta.select()
    document.execCommand('copy')
    ta.remove()
  }
}

function CopyButton({ text, label = 'Copy', className = 'link', icon = false }) {
  const [done, setDone] = useState(false)
  const copy = async () => { await copyText(text); setDone(true); setTimeout(() => setDone(false), 1800) }
  if (icon) return <button type="button" className={'ib tb' + (done ? ' good' : '')} data-tip={done ? 'Copied' : label} aria-label={label} onClick={copy}><Icon name={done ? 'check' : 'copy'} size={16} /></button>
  return (
    <button type="button" className={className} title="Copy to clipboard"
      onClick={copy}>
      {done ? '✓ Copied' : label}
    </button>
  )
}

const tone = (v) => (!v ? 'none' : v >= 4 ? 'good' : v >= 3 ? 'mid' : 'low')

/* ---------- icons ---------- */

const ICONS = {
  dashboard: 'M3 13h8V3H3v10zm0 8h8v-6H3v6zm10 0h8V11h-8v10zm0-18v6h8V3h-8z',
  list: 'M4 6h16M4 12h16M4 18h10',
  check: 'M5 13l4 4L19 7',
  edit: 'M4 20h4L19 9l-4-4L4 16v4zM14 6l4 4',
  chart: 'M4 20V10M10 20V4M16 20v-8M22 20H2',
  user: 'M12 12a4 4 0 100-8 4 4 0 000 8zM4 21a8 8 0 0116 0',
  star: 'M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9L12 3z',
  clock: 'M12 7v5l3 2M12 21a9 9 0 100-18 9 9 0 000 18z',
  users: 'M16 11a3 3 0 100-6M8 11a3 3 0 100-6 3 3 0 000 6zM2 20a6 6 0 0112 0M14 14a6 6 0 018 6',
  logout: 'M9 4H5v16h4M16 8l4 4-4 4M20 12H9',
  download: 'M12 3v12m0 0l-4-4m4 4l4-4M4 21h16',
  building: 'M4 21V5l8-2v18M12 9h8v12M8 8h.01M8 12h.01M8 16h.01M16 13h.01M16 17h.01M2 21h20',
  alert: 'M12 9v4M12 17h.01M10.3 3.9L2.4 18a2 2 0 001.7 3h15.8a2 2 0 001.7-3L13.7 3.9a2 2 0 00-3.4 0z',
  eye: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 15a3 3 0 100-6 3 3 0 000 6z',
  eyeOff: 'M3 3l18 18M10.6 6.1A9.8 9.8 0 0112 6c6 0 10 6 10 6a17 17 0 01-3.2 3.7M6.6 6.7C3.9 8.4 2 12 2 12s4 7 10 7c1.5 0 2.9-.4 4.1-1M9.9 9.9a3 3 0 004.2 4.2',
  search: 'M11 19a8 8 0 100-16 8 8 0 000 16zM21 21l-4.3-4.3',
  shield: 'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6l8-3z',
  trash: 'M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3',
  x: 'M6 6l12 12M18 6L6 18',
  lock: 'M6 11h12v9H6zM8 11V8a4 4 0 018 0v3',
  unlock: 'M6 11h12v9H6zM8 11V8a4 4 0 017.5-1.5',
  copy: 'M9 9h11v11H9zM5 15H4V4h11v1',
  upload: 'M12 15V3m0 0L8 7m4-4l4 4M4 21h16',
  file: 'M14 3H6v18h12V7l-4-4zM14 3v4h4M9 13h6M9 17h6',
  key: 'M15 7a4 4 0 11-3.5 5.9L4 20v-3h3v-3h3l1.5-1.5A4 4 0 0115 7z',
  plus: 'M12 5v14M5 12h14',
}
const Icon = ({ name, size = 18 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={ICONS[name]} />
  </svg>
)

/* ---------- shared widgets ---------- */

// Small icon button with a tooltip. tone: '' | 'good' | 'red'
const IconBtn = ({ icon, label, tone = '', onClick, disabled }) => (
  <button type="button" className={'ib ' + tone} data-tip={label} aria-label={label} onClick={onClick} disabled={disabled}><Icon name={icon} size={16} /></button>
)

const initials = (n) => n.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).map((w) => w.match(/[\p{L}\p{N}]/u)[0]).slice(0, 2).join('').toUpperCase()
const hue = (n) => [...n].reduce((a, c) => a + c.charCodeAt(0), 0) % 360
const Avatar = ({ name, size = 36 }) => (
  <span className="avatar" style={{ width: size, height: size, fontSize: size * 0.38, background: `hsl(${hue(name)} 55% 92%)`, color: `hsl(${hue(name)} 55% 28%)` }}>{initials(name)}</span>
)

function Field({ label, required = true, children, hint }) {
  return (
    <label className="field">
      <span className="field-label">{label}{required && <b className="req"> *</b>}</span>
      {children}
      {hint && <span className="hint">{hint}</span>}
    </label>
  )
}

// Program picker: "All" plus TVET, Degree, Masters as checkboxes. value is an array of program ids.
function ProgramChecks({ value = [], onChange }) {
  const { programs } = useStore()
  const all = programs.length > 0 && programs.every((p) => value.includes(p.id))
  return (
    <div className="checks">
      <label className="check all"><input type="checkbox" checked={all} onChange={(e) => onChange(e.target.checked ? programs.map((p) => p.id) : [])} /> All</label>
      {programs.map((p) => (
        <label key={p.id} className="check">
          <input type="checkbox" checked={value.includes(p.id)} onChange={(e) => onChange(e.target.checked ? [...value, p.id] : value.filter((x) => x !== p.id))} />
          {p.name}
        </label>
      ))}
    </div>
  )
}

function Select({ value, onChange, options, placeholder = 'Select…' }) {
  return (
    <select value={value} onChange={(e) => onChange(e.target.value)} required>
      <option value="">{placeholder}</option>
      {options.map((o) => {
        const [v, l] = Array.isArray(o) ? o : [o, o]
        return <option key={v} value={v}>{l}</option>
      })}
    </select>
  )
}

const Badge = ({ status }) => <span className={'badge ' + status}>{status}</span>
const Score = ({ v }) => <span className={'chip ' + tone(v)}>{v ? v.toFixed(2) : '—'}</span>

function Panel({ title, sub, right, children, flush }) {
  return (
    <section className="panel">
      {(title || right) && (
        <div className="panel-head">
          <div><h2>{title}</h2>{sub && <p>{sub}</p>}</div>
          {right}
        </div>
      )}
      <div className={flush ? 'panel-body flush' : 'panel-body'}>{children}</div>
    </section>
  )
}

const Kpi = ({ icon, label, value, accent }) => (
  <div className={'kpi ' + (accent || '')}>
    <span className="kpi-icon"><Icon name={icon} size={20} /></span>
    <div><div className="kpi-v">{value}</div><div className="kpi-l">{label}</div></div>
  </div>
)

const Meter = ({ v, max = 5 }) => (
  <span className="meter"><i className={tone(v)} style={{ width: `${(v / max) * 100}%` }} /></span>
)

function Empty({ icon = 'list', text }) {
  return <div className="empty"><Icon name={icon} size={28} /><p>{text}</p></div>
}

function Success({ title, text, onAgain }) {
  return (
    <div className="panel success">
      <span className="success-icon"><Icon name="check" size={30} /></span>
      <h2>{title}</h2>
      <p>{text}</p>
      <button className="btn" onClick={onAgain}>Submit another</button>
    </div>
  )
}

/* Rating scale: one card per question, five labelled buttons. */
function Questions({ rows, values, onChange, offset = 0, legend = true }) {
  return (
    <div className="qlist">
      {legend && (
        <div className="scale-legend">
          {RATING_LABELS.map((l, i) => <span key={l}><b>{i + 1}</b> {l}</span>)}
        </div>
      )}
      {rows.map(([id, text], i) => (
        <div key={id} className={'q' + (values[id] ? ' answered' : '')}>
          <div className="q-text"><span className="q-no">{offset + i + 1}</span>{text}</div>
          <div className="scale" role="radiogroup" aria-label={text}>
            {[1, 2, 3, 4, 5].map((n) => (
              <button type="button" key={n} role="radio" aria-checked={values[id] === n} title={RATING_LABELS[n - 1]}
                className={values[id] === n ? 'on s' + n : ''} onClick={() => onChange({ ...values, [id]: n })}>{n}</button>
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}

const groupItems = (list) => {
  const out = []
  list.forEach((c) => {
    const g = c.group || ''
    let x = out.find((y) => y.g === g)
    if (!x) { x = { g, items: [] }; out.push(x) }
    x.items.push(c)
  })
  return out
}

function CriteriaQuestions({ criteria, values, onChange }) {
  let offset = 0
  return groupItems(criteria).map(({ g, items }, gi) => {
    const o = offset
    offset += items.length
    return (
      <div key={g || 'x'} className="qgroup">
        {g && <h4 className="qgroup-title">{g}</h4>}
        <Questions rows={items.map((c) => [c.id, c.text])} values={values} onChange={onChange} offset={o} legend={gi === 0} />
      </div>
    )
  })
}

function CriteriaReadout({ rec, type }) {
  const { criteriaOf } = useStore()
  const list = criteriaOf(rec.program, type).filter((c) => rec.ratings[c.id])
  if (!list.length) return <p className="muted">The ratings for this evaluation are no longer available.</p>
  return groupItems(list).map(({ g, items }) => (
    <div key={g || 'x'}>
      {g && <h4>{g}</h4>}
      {items.map((c) => <div key={c.id} className="metric"><span>{c.text}</span><Meter v={rec.ratings[c.id]} /><b>{rec.ratings[c.id]}/5</b></div>)}
    </div>
  ))
}

const NoCriteria = ({ what }) => (
  <Empty icon="list" text={`The administrator has not prepared the ${what} criteria for this program yet. Please check back later.`} />
)

function Progress({ done, total }) {
  const pct = Math.round((done / total) * 100)
  return (
    <div className="progress">
      <span>{done} of {total} questions answered</span>
      <span className="progress-bar"><i style={{ width: pct + '%' }} /></span>
      <b>{pct}%</b>
    </div>
  )
}

/* ---------- login ---------- */

function Login({ onBack }) {
  const { login } = useStore()
  const [email, setEmail] = useState('')
  const [pw, setPw] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const go = (e, p) => { if (busy) return; setBusy(true); setErr(''); login(e, p).then((m) => { setErr(m); setBusy(false) }) }
  return (
    <div className="login">
      <div className="login-hero">
        <h1>Quality training starts with honest feedback.</h1>
        <p>One portal for instructor self-assessment, trainee feedback and departmental review, built for TVET quality assurance. Instructors reflect on their own delivery, trainees rate their instructors anonymously with shared student access, department heads review and approve, and administrators register users and monitor results.</p>
      </div>
      <div className="login-side">
        <div className="login-card">
          <div className="login-brand"><img src="/admas-logo.png" alt="" width="64" height="64" /><span>Admas University<small>Instructor evaluation portal</small></span></div>
          <h2>Sign in</h2>
          <p className="muted">Use the credentials provided by your institution.</p>
          <form onSubmit={(e) => { e.preventDefault(); go(email, pw) }}>
            <Field label="Email or username"><input type="text" autoComplete="username" placeholder="you@institution.edu" value={email} onChange={(e) => setEmail(e.target.value)} required /></Field>
            <Field label="Password"><input type="password" placeholder="••••••••" value={pw} onChange={(e) => setPw(e.target.value)} required /></Field>
            {err && <p className="error">{err}</p>}
            <button className="btn primary wide">Sign in</button>
          </form>
          <button type="button" className="link back-home" onClick={onBack}>← Back to the home page</button>
        </div>
      </div>
    </div>
  )
}

/* ---------- trainer ---------- */

function SelfEvalForm() {
  const [dupErr, setDupErr] = useState('')
  const { user, addSelfEval, units: allUnits, fieldsOf, programs, criteriaOf } = useStore()
  const me = user
  const myPrograms = programs.filter((p) => (me.programs || []).includes(p.id))
  const blank = { program: myPrograms.length === 1 ? myPrograms[0].id : '', year: '', semester: '', unitId: '', field: '', ratings: {}, comment: '' }
  const [f, setF] = useState(blank)
  const [done, setDone] = useState(false)
  const set = (k) => (v) => setF((s) => ({ ...s, [k]: v }))
  const prog = programs.find((p) => p.id === f.program)
  const units = allUnits.filter((u) => u.dept === me.dept && u.program === f.program)
  const criteria = criteriaOf(f.program, 'self')
  const total = criteria.length
  const answered = criteria.filter((c) => f.ratings[c.id]).length

  if (!myPrograms.length) return <Panel><Empty icon="list" text="No program has been assigned to you yet. Please contact the administrator." /></Panel>
  if (done) return <Success title="Self-evaluation submitted" text="Your department head has been notified and will review it. You can track the status under My submissions." onAgain={() => { setDone(false); setF(blank) }} />

  return (
    <form onSubmit={(e) => {
      e.preventDefault()
      if (!total || answered < total) return
      const r = addSelfEval({ trainerId: me.id, ...f, ratings: Object.fromEntries(criteria.map((c) => [c.id, f.ratings[c.id]])) })
      if (r) { setDupErr(r); window.scrollTo({ top: 0, behavior: 'smooth' }); return }
      setDupErr('')
      setDone(true)
    }}>
      {dupErr && <div className="notice err">{dupErr}</div>}
      {f.program && total > 0 && <Progress done={answered} total={total} />}
      <Panel title="1 · Instructor profile" sub="Your details are filled in from your account.">
        <div className="profile">
          <Avatar name={me.name} size={56} />
          <div><h3>{me.name}</h3><p className="muted">{me.email}{me.phone ? ` · ${me.phone}` : ''}</p>
            <p className="tags"><span>{me.dept}</span><span>{empLabel(me.employment)}</span><span>{me.sex}</span></p></div>
        </div>
        <div className="grid2">
          <Field label="Program"><Select value={f.program} onChange={(v) => setF((s) => ({ ...s, program: v, unitId: '', ratings: {} }))} options={myPrograms.map((p) => [p.id, p.name])} /></Field>
          <Field label="Field of profession"><Select value={f.field} onChange={set('field')} options={fieldsOf(me.dept)} /></Field>
          <Field label="Academic year"><Select value={f.year} onChange={set('year')} options={YEARS} /></Field>
          <Field label="Semester"><Select value={f.semester} onChange={set('semester')} options={SEMESTERS} /></Field>
        </div>
        <Field label={`${prog?.unitLabel ?? 'Unit / course'} you are currently delivering`}>
          <Select value={f.unitId} onChange={set('unitId')} options={units.map((u) => [u.id, u.title])} placeholder={!f.program ? 'Choose a program first' : units.length ? 'Select…' : 'None added yet'} />
          {f.program && !units.length && <span className="hint">No {(prog?.unitLabel || 'unit').toLowerCase()}s are registered for {prog?.name} in your department yet. Ask the administrator to add them under Departments → Manage.</span>}
        </Field>
      </Panel>
      <Panel title="2 · Self-assessment checklist" sub={prog ? `${prog.name} program · rate how well each statement describes you.` : 'Choose a program above.'}>
        {!f.program ? <Empty icon="list" text="Choose a program to see its checklist." /> : !total ? <NoCriteria what="self-assessment" /> : (
          <CriteriaQuestions criteria={criteria} values={f.ratings} onChange={set('ratings')} />
        )}
      </Panel>
      <Panel title="3 · Reflection">
        <Field label="Strengths, challenges and your improvement plan" required={false}>
          <textarea rows={4} placeholder="Write a short reflection…" value={f.comment} onChange={(e) => set('comment')(e.target.value)} />
        </Field>
        <div className="form-actions">
          {total > 0 && answered < total && <span className="hint">Answer all {total} questions to submit.</span>}
          <button className="btn primary" disabled={!total || answered < total}>Submit for approval</button>
        </div>
      </Panel>
    </form>
  )
}

function MySelfEvals() {
  const { user, selfEvals, unitTitle, programName } = useStore()
  const [q, setQ] = useState('')
  const [st, setSt] = useState('')
  const [year, setYear] = useState('')
  const [sem, setSem] = useState('')
  const mine = selfEvals.filter((e) => e.trainerId === user.trainerId && (!st || e.status === st) && (!year || e.year === year) && (!sem || e.semester === sem) && hit(q, unitTitle(e.unitId), e.headNote || '', e.comment || ''))
  return (
    <Panel title="Submission history" sub="Self-evaluations you have sent for approval." flush>
      <div className="toolbar pad">
        <Search value={q} onChange={setQ} placeholder="Search unit or note…" />
        <Pick value={st} onChange={setSt} label="Status" options={[['pending', 'Pending'], ['approved', 'Approved'], ['rejected', 'Rejected']]} />
        <Period year={year} setYear={setYear} sem={sem} setSem={setSem} />
        <ClearBtn active={q || st || year || sem} onClick={() => { setQ(''); setSt(''); setYear(''); setSem('') }} />
      </div>
      {!mine.length ? <Empty text="No self-evaluations match." /> : (
        <div className="table-wrap"><table className="table">
          <thead><tr><th>Submitted</th><th>Program</th><th>Period</th><th>Unit / course</th><th>Score</th><th>Status</th><th>Department head note</th></tr></thead>
          <tbody>
            {mine.map((e) => (
              <tr key={e.id}>
                <td>{e.date}</td><td>{programName(e.program)}</td><td>{e.year} · Sem {e.semester}</td><td>{unitTitle(e.unitId)}</td>
                <td><Score v={avg(e.ratings)} /></td><td><Badge status={e.status} /></td><td className="muted">{e.headNote || '—'}</td>
              </tr>
            ))}
          </tbody>
        </table></div>
      )}
    </Panel>
  )
}

function ProgramBreakdown({ program, stu, dep, self, only }) {
  const { criteriaOf } = useStore()
  const block = (title, evals, type) => {
    const crit = criteriaOf(program.id, type).filter((c) => evals.some((e) => e.ratings[c.id]))
    return (
      <div className="bd-block">
        <h4>{title}</h4>
        {!evals.length ? <p className="muted">None yet.</p> : crit.map((c) => {
          const v = mean(evals.filter((e) => e.ratings[c.id]).map((e) => e.ratings[c.id]))
          return <div key={c.id} className="metric"><span>{c.text}</span><Meter v={v} /><Score v={v} /></div>
        })}
      </div>
    )
  }
  return (
    <Panel title={`${program.name} program`} sub="Average rating per criterion, using the checklist for this program.">
      {(!only || only === 'student') && block('Student feedback', stu, 'student')}
      {(!only || only === 'dept') && block('Department evaluation', dep, 'dept')}
      {(!only || only === 'self') && block('Self evaluation (approved)', self, 'self')}
    </Panel>
  )
}

function MyResults() {
  const { user } = useStore()
  return <ResultsView trainer={user} />
}

// Every individual submission for one trainer. Admins and department heads can open each one and approve or reject it.
function SubmissionList({ kind, items, title, sub }) {
  const ask = useConfirm()
  const { user, programName, unitTitle, updateEvaluation, review, deleteEvaluation } = useStore()
  const [open, setOpen] = useState('')
  const [edit, setEdit] = useState(null)
  const all = [...items].sort((a, b) => (b.date || '').localeCompare(a.date || ''))
  const { rows, pager } = usePaged(all, 10)
  const decide = (e, status) => (kind === 'self' ? review(e.id, status, e.headNote || '') : updateEvaluation(kind, e.id, { status }))
  const reviewable = kind !== 'dept'
  return (
    <Panel title={title} sub={sub} flush>
      <div className="table-wrap"><table className="table subs">
        <thead><tr><th>#</th><th>Date</th><th>Period</th><th>Program</th><th>Course</th><th>Score</th>{reviewable && <th>Status</th>}<th /></tr></thead>
        <tbody>
          {rows.map((e, i) => (
            <Fragment key={e.id}>
              <tr>
                <td>{(pager.page - 1) * pager.size + i + 1}</td><td>{e.date}</td><td>{e.year} · {e.semester}</td><td>{programName(e.program)}</td>
                <td>{e.unitId ? unitTitle(e.unitId) : '—'}{e.section ? ` · ${e.section}` : ''}</td><td><Score v={avg(e.ratings)} /></td>
                {reviewable && <td><Badge status={e.status || 'approved'} /></td>}
                <td className="actions">
                  <IconBtn icon={open === e.id ? 'eyeOff' : 'eye'} label={open === e.id ? 'Hide details' : 'View details'} onClick={() => setOpen(open === e.id ? '' : e.id)} />
                  {reviewable && (e.status || 'approved') !== 'approved' && <IconBtn icon="check" label="Approve" tone="good" onClick={() => decide(e, 'approved')} />}
                  {reviewable && (e.status || 'approved') !== 'rejected' && <IconBtn icon="x" label="Reject" tone="red" onClick={() => decide(e, 'rejected')} />}
                  {user.role === 'admin' && <IconBtn icon="edit" label="Edit" onClick={() => setEdit(e)} />}
                  {user.role === 'admin' && <IconBtn icon="trash" label="Delete submission" tone="red" onClick={() => ask('Delete this submission? This cannot be undone.', { label: 'Delete' }).then((ok) => ok && deleteEvaluation(kind, e.id))} />}
                </td>
              </tr>
              {open === e.id && (
                <tr className="expand"><td colSpan={reviewable ? 8 : 7}>
                  <CriteriaReadout rec={e} type={kind} />
                  {e.comment && <blockquote>“{e.comment}”</blockquote>}
                  {e.headNote && <p className="hint">Head's note: {e.headNote}</p>}
                </td></tr>
              )}
            </Fragment>
          ))}
          {!all.length && <tr><td colSpan="8">None for the selected filters.</td></tr>}
        </tbody>
      </table></div>
      <Pager pager={pager} />
      {edit && <EvalEditDialog key={edit.id} kind={kind} rec={edit} onClose={() => setEdit(null)} />}
    </Panel>
  )
}

// Everything students, the department and the trainer said about one trainer.
function ResultsView({ trainer: user, manage = false, profile = null }) {
  const { allStudentEvals: sAll, selfEvals: seAll, deptEvals: dAll, programs, programName, unitTitle } = useStore()
  const [year, setYear] = useState('')
  const [sem, setSem] = useState('')
  const [pg, setPg] = useState('')
  const [tab, setTab] = useState('student')
  const [avgOpen, setAvgOpen] = useState(false)
  // Trainers see the averages straight away; admins and heads already have the individual submissions, so the averages are on request.
  const showAvg = !manage || avgOpen
  const inP = (e) => (!year || e.year === year) && (!sem || e.semester === sem) && (!pg || e.program === pg)
  const studentEvals = sAll.filter((e) => inP(e) && isCounted(e)), selfEvals = seAll.filter(inP), deptEvals = dAll.filter(inP)
  const studentEvalsAll = sAll.filter((e) => (!year || e.year === year) && (!sem || e.semester === sem) && isCounted(e))
  const selfEvalsAll = seAll.filter((e) => (!year || e.year === year) && (!sem || e.semester === sem))
  const deptEvalsAll = dAll.filter((e) => (!year || e.year === year) && (!sem || e.semester === sem))
  const sc = trainerScores(user.id, { studentEvals, selfEvals, deptEvals })
  const stu = studentEvals.filter((e) => e.trainerId === user.id)
  const stuAll = sAll.filter((e) => inP(e) && e.trainerId === user.id)
  const stuWaiting = stuAll.filter((e) => e.status === 'pending').length
  const dep = deptEvals.filter((e) => e.trainerId === user.id)
  const self = selfEvals.filter((e) => e.trainerId === user.id)
  const approvedSelf = self.filter((e) => e.status === 'approved')
  const mine = programs.filter((p) => (user.programs || []).includes(p.id))
  // Averages for each program the trainer teaches, so the programs can be compared and picked.
  const byProgram = mine.map((p) => {
    const inPrg = (e) => (!year || e.year === year) && (!sem || e.semester === sem) && e.program === p.id
    const x = trainerScores(user.id, { studentEvals: sAll.filter((e) => inPrg(e) && isCounted(e)), selfEvals: seAll.filter(inPrg), deptEvals: dAll.filter(inPrg) })
    return { p, x }
  })
  // Many students can evaluate one trainer in the same section, so student responses are summarised per course, section and period.
  const studentGroups = Object.values(stu.reduce((acc, e) => {
    const key = [e.program, e.unitId, e.section, e.year, e.semester].join('|')
    const g = (acc[key] ||= { key, program: e.program, unitId: e.unitId, section: e.section, year: e.year, semester: e.semester, n: 0, sum: 0, last: e.date })
    g.n += 1; g.sum += avg(e.ratings); if (e.date > g.last) g.last = e.date
    return acc
  }, {})).map((g) => ({ ...g, v: g.sum / g.n }))
  const sg = usePaged(studentGroups, 10), dg = usePaged(dep, 10), selfPg = usePaged(self, 10)
  const sources = [
    { key: 'student', title: 'Students', note: `${sc.student.n} approved${stuWaiting ? `, ${stuWaiting} awaiting approval` : ''}`, icon: 'users' },
    { key: 'dept', title: 'Department', note: `${sc.dept.n} evaluation${sc.dept.n === 1 ? '' : 's'}`, icon: 'shield' },
    { key: 'self', title: 'Self evaluation', note: `${sc.self.n} approved${self.length > approvedSelf.length ? `, ${self.length - approvedSelf.length} awaiting approval` : ''}`, icon: 'user' },
  ]
  const kpiEl = (
    <>
      <div className="kpis" role="tablist" aria-label="Evaluation source">
        {sources.map((x) => (
          <button type="button" role="tab" aria-selected={tab === x.key} key={x.key} className={'source' + (tab === x.key ? ' on' : '')} onClick={() => setTab(x.key)}>
            <div className="source-top"><span className="kpi-icon"><Icon name={x.icon} size={18} /></span><span className="w">{WEIGHTS[x.key]}% weight</span></div>
            <small>{x.title}</small>
            <div className="source-v">{sc[x.key].v ? sc[x.key].v.toFixed(2) : '—'}<span> / 5</span></div>
            <Meter v={sc[x.key].v} />
            <small>{x.note}</small>
            <em className="source-open">{tab === x.key ? 'Showing below' : 'Click to view'}</em>
          </button>
        ))}
      </div>
    </>
  )
  const tabsEl = (
    <>
      {tab === 'student' && (
        <>
          {!stu.length && <Panel><Empty icon="chart" text="No student evaluations for the selected filters." /></Panel>}
          {showAvg && mine.filter((p) => stu.some((e) => e.program === p.id)).map((p) => <ProgramBreakdown key={p.id} only="student" program={p} stu={stu.filter((e) => e.program === p.id)} dep={[]} self={[]} />)}
          {manage && <SubmissionList kind="student" items={stuAll} title="Individual student submissions" sub="Each response is anonymous. Only approved responses count towards the score; approve or reject each one." />}
          {!manage && !!stu.length && (
            <Panel title="Student responses" sub="Many students can evaluate the same course and section; responses are grouped and anonymous." flush>
              <div className="table-wrap"><table className="table">
                <thead><tr><th>Responses</th><th>Last given</th><th>Period</th><th>Program</th><th>Course</th><th>Average</th></tr></thead>
                <tbody>{sg.rows.map((g) => (
                  <tr key={g.key}><td>{g.n}</td><td>{g.last}</td><td>{g.year} · {g.semester}</td><td>{programName(g.program)}</td><td>{g.unitId ? unitTitle(g.unitId) : '—'}{g.section ? ` · ${g.section}` : ''}</td><td><Score v={g.v} /></td></tr>
                ))}</tbody>
              </table></div>
              <Pager pager={sg.pager} />
            </Panel>
          )}
          {!manage && <Panel title="Student comments" sub="Anonymous.">
            {stu.filter((e) => e.comment).map((e) => <blockquote key={e.id}>“{e.comment}”<small>Student · {e.date}</small></blockquote>)}
            {!stu.some((e) => e.comment) && <Empty icon="edit" text="No student comments yet." />}
          </Panel>}
        </>
      )}
      {tab === 'dept' && (
        <>
          {!dep.length && <Panel><Empty icon="chart" text="No department evaluations for the selected filters." /></Panel>}
          {showAvg && mine.filter((p) => dep.some((e) => e.program === p.id)).map((p) => <ProgramBreakdown key={p.id} only="dept" program={p} stu={[]} dep={dep.filter((e) => e.program === p.id)} self={[]} />)}
          {manage && <SubmissionList kind="dept" items={dep} title="Department evaluations" sub="Given by the department head. Open one to see every rating." />}
          {!manage && !!dep.length && (
            <Panel title="Department evaluations" sub="Given by the department head." flush>
              <div className="table-wrap"><table className="table">
                <thead><tr><th>Date</th><th>Period</th><th>Program</th><th>Score</th><th>Comment</th></tr></thead>
                <tbody>{dg.rows.map((e) => <tr key={e.id}><td>{e.date}</td><td>{e.year} · {e.semester}</td><td>{programName(e.program)}</td><td><Score v={avg(e.ratings)} /></td><td>{e.comment || '—'}</td></tr>)}</tbody>
              </table></div>
              <Pager pager={dg.pager} />
            </Panel>
          )}
        </>
      )}
      {tab === 'self' && (
        <>
          {!self.length && <Panel><Empty icon="chart" text="No self evaluations for the selected filters." /></Panel>}
          {showAvg && mine.filter((p) => approvedSelf.some((e) => e.program === p.id)).map((p) => <ProgramBreakdown key={p.id} only="self" program={p} stu={[]} dep={[]} self={approvedSelf.filter((e) => e.program === p.id)} />)}
          {manage && <SubmissionList kind="self" items={self} title="Self evaluations" sub="Approve or reject each one. Only approved self evaluations count." />}
          {!manage && !!self.length && (
            <Panel title="Self evaluations" sub="Only approved ones count towards the overall score." flush>
              <div className="table-wrap"><table className="table">
                <thead><tr><th>Date</th><th>Period</th><th>Program</th><th>Course</th><th>Score</th><th>Status</th><th>Head's note</th></tr></thead>
                <tbody>{selfPg.rows.map((e) => <tr key={e.id}><td>{e.date}</td><td>{e.year} · {e.semester}</td><td>{programName(e.program)}</td><td>{e.unitId ? unitTitle(e.unitId) : '—'}</td><td><Score v={avg(e.ratings)} /></td><td><Badge status={e.status} /></td><td>{e.headNote || '—'}</td></tr>)}</tbody>
              </table></div>
              <Pager pager={selfPg.pager} />
            </Panel>
          )}
        </>
      )}
    </>
  )
  if (manage) {
    const all = trainerScores(user.id, { studentEvals: studentEvalsAll, selfEvals: selfEvalsAll, deptEvals: deptEvalsAll })
    const ov = pg ? (byProgram.find((b) => b.p.id === pg)?.x || sc) : all
    return (
      <div className="rv-split">
        <div className="rv-side">
          {profile}
        </div>
        <div className="rv-main">
          <div className="rv-top">
          <div className="rv-total">
            <small>Overall total{pg ? ' · ' + programName(pg) : ''}</small>
            <div className="rv-total-v">{ov.overall ? ov.overall.toFixed(2) : '—'}<span> / 5</span></div>
            <div className="rv-total-g">{gradeLabel(ov.overall)}{ov.overall ? ` · ${Math.round((ov.overall / 5) * 100)}%` : ''}</div>
            <Meter v={ov.overall} />
            <p>Students {WEIGHTS.student}% · Department {WEIGHTS.dept}% · Self {WEIGHTS.self}%</p>
            {!pg && byProgram.length > 1 && (
              <div className="rv-progs">
                {byProgram.map(({ p, x }) => <button type="button" key={p.id} onClick={() => setPg(p.id)}><span>{p.name}</span><b>{x.overall ? x.overall.toFixed(2) : '—'}</b></button>)}
              </div>
            )}
          </div>
          <div className="rv-filters top-right">
            <label><small>Year</small><select value={year} onChange={(e) => setYear(e.target.value)}><option value="">All</option>{YEARS.map((y) => <option key={y}>{y}</option>)}</select></label>
            <label><small>Semester</small><select value={sem} onChange={(e) => setSem(e.target.value)}><option value="">All</option>{SEMESTERS.map((x) => <option key={x}>{x}</option>)}</select></label>
            <label><small>Program</small><select value={pg} onChange={(e) => setPg(e.target.value)}><option value="">All</option>{mine.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
            {(pg || year || sem) && <button type="button" className="link" onClick={() => { setPg(''); setYear(''); setSem('') }}>Clear filters</button>}
          </div>
          </div>
          {kpiEl}
      {manage && (
        <button type="button" className="btn" onClick={() => setAvgOpen(!avgOpen)} aria-expanded={avgOpen}>
          {avgOpen ? 'Hide criteria averages' : 'Show criteria averages (average of all submissions per statement)'}
        </button>
      )}
          {tabsEl}
        </div>
      </div>
    )
  }
  return (
    <>
      <div className="toolbar">
        <Period year={year} setYear={setYear} sem={sem} setSem={setSem} />
        <ClearBtn active={pg || year || sem} onClick={() => { setPg(''); setYear(''); setSem('') }} />
      </div>
      {mine.length > 0 && (
        <div className="prog-tabs" role="tablist" aria-label="Program">
          <button type="button" role="tab" aria-selected={!pg} className={'prog-tab' + (!pg ? ' on' : '')} onClick={() => setPg('')}>
            <b>All programs</b><span className="prog-v">{trainerScores(user.id, { studentEvals: sAll.filter((e) => (!year || e.year === year) && (!sem || e.semester === sem) && isCounted(e)), selfEvals: seAll.filter((e) => (!year || e.year === year) && (!sem || e.semester === sem)), deptEvals: dAll.filter((e) => (!year || e.year === year) && (!sem || e.semester === sem)) }).overall?.toFixed(2) || '—'}</span>
            <small>{mine.map((p) => p.name).join(' + ')}</small>
          </button>
          {byProgram.map(({ p, x }) => (
            <button type="button" role="tab" aria-selected={pg === p.id} key={p.id} className={'prog-tab' + (pg === p.id ? ' on' : '')} onClick={() => setPg(p.id)}>
              <b>{p.name}</b><span className="prog-v">{x.overall ? x.overall.toFixed(2) : '—'}</span>
              <small>Students {x.student.v ? x.student.v.toFixed(2) : '—'} · Dept {x.dept.v ? x.dept.v.toFixed(2) : '—'} · Self {x.self.v ? x.self.v.toFixed(2) : '—'}</small>
            </button>
          ))}
        </div>
      )}
      <div className="overall">
        <div>
          <small>Overall total</small>
          <div className="overall-v">{sc.overall ? sc.overall.toFixed(2) : '—'}<span> / 5</span></div>
          <div className="overall-g">{gradeLabel(sc.overall)}{sc.overall ? ` · ${Math.round((sc.overall / 5) * 100)}%` : ''}</div>
        </div>
        <div className="overall-r">
          <Meter v={sc.overall} />
          <p>Weighted average: students {WEIGHTS.student}%, department {WEIGHTS.dept}%, self {WEIGHTS.self}%.
            {sc.covered < 100 && sc.covered > 0 && ` Some results are not in yet, so this total uses the ${sc.covered}% available.`}</p>
        </div>
      </div>
      {kpiEl}
      {tabsEl}
    </>
  )
}

/* ---------- trainer directory (admin and department heads) ---------- */

function TrainersPage() {
  const store = useStore()
  const { user, trainers, deptNames, programs, programName } = store
  const [q, setQ] = useState('')
  const [dept, setDept] = useState('')
  const [pg, setPg] = useState('')
  const [emp, setEmp] = useState('')
  const [year, setYear] = useState('')
  const [sem, setSem] = useState('')
  const [order, setOrder] = useState('high')
  const [limit, setLimit] = useState('')
  const [open, setOpen] = useState(null)
  const scope = user.dept || dept
  const inScope = (e) => (!year || e.year === year) && (!sem || e.semester === sem) && (!pg || e.program === pg)
  const evals = { studentEvals: store.studentEvals.filter(inScope), deptEvals: store.deptEvals.filter(inScope), selfEvals: store.selfEvals.filter(inScope) }
  // Rank every trainer in scope by overall result (unscored trainers have no rank and go last).
  const ranked = trainers
    .filter((t) => (!user.dept || t.dept === user.dept) && (!dept || t.dept === dept) && (!pg || (t.programs || []).includes(pg)) && (!emp || t.employment === emp))
    .map((t) => ({ t, sc: trainerScores(t.id, evals) }))
    .sort((a, b) => (b.sc.overall || 0) - (a.sc.overall || 0) || b.sc.student.n - a.sc.student.n || a.t.name.localeCompare(b.t.name))
    .map((r, i) => ({ ...r, rank: r.sc.overall ? i + 1 : null }))
  const scored = ranked.filter((r) => r.rank), unscored = ranked.filter((r) => !r.rank)
  const ordered = order === 'low' ? [...scored].reverse().concat(unscored) : order === 'name' ? [...ranked].sort((a, b) => a.t.name.localeCompare(b.t.name)) : ranked
  const n = parseInt(limit, 10)
  const rows = (n > 0 ? (order === 'name' ? ordered : ordered.filter((r) => r.rank)).slice(0, n) : ordered)
    .filter(({ t }) => hit(q, t.name, t.phone || '', t.email, t.dept, t.employment || ''))
  const { rows: pageRows, pager } = usePaged(rows, 10)
  const title = n > 0 && order !== 'name' ? `${order === 'low' ? 'Lowest' : 'Top'} ${n} instructors` : 'Instructors'
  const exportCsv = () => {
    const f = (v) => (v ? v.toFixed(2) : '')
    const lines = [['Rank', 'Instructor', 'Department', 'Programs', 'Status', 'Students', 'Department', 'Self', 'Overall'],
      ...rows.map(({ t, sc, rank }) => [rank || '', t.name, t.dept, (t.programs || []).map(programName).join(' + '), empLabel(t.employment), f(sc.student.v), f(sc.dept.v), f(sc.self.v), f(sc.overall)])]
    const blob = new Blob([lines.map((l) => l.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n')], { type: 'text/csv' })
    const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: `${title.toLowerCase().replace(/\s+/g, '-')}.csv` })
    a.click(); URL.revokeObjectURL(a.href)
  }
  const cur = open && trainers.find((t) => t.id === open)
  return (
    <>
      <div className="toolbar">
        <Search value={q} onChange={setQ} placeholder="Search by name, phone, email…" />
        {!user.dept && <Pick value={dept} onChange={setDept} label="Department" options={deptNames} />}
        <Pick value={pg} onChange={setPg} label="Program" options={programs.map((p) => [p.id, p.name])} />
        <Pick value={emp} onChange={setEmp} label="Type" options={[['Fulltime', 'Full-time'], ['Part-time', 'Part-time']]} />
        <Period year={year} setYear={setYear} sem={sem} setSem={setSem} />
        <Pick value={order} onChange={setOrder} label="Order" noAll options={[['high', 'Highest first'], ['low', 'Lowest first'], ['name', 'Name A–Z']]} />
        <label className="pick num">
          <span>Show</span>
          <input type="number" min="1" placeholder="All" list="rank-counts" value={limit} onChange={(e) => setLimit(e.target.value.replace(/\D/g, ''))} aria-label="How many instructors to show" />
        </label>
        <datalist id="rank-counts"><option value="5" /><option value="10" /><option value="20" /><option value="50" /></datalist>
        <ClearBtn active={q || dept || pg || emp || year || sem || limit || order !== 'high'} onClick={() => { setQ(''); setDept(''); setPg(''); setEmp(''); setYear(''); setSem(''); setLimit(''); setOrder('high') }} />
        <span className="spacer" />
        <IconBtn icon="download" label="Export CSV" tone="tb" onClick={exportCsv} disabled={!rows.length} />
      </div>
      <Panel title={`${title}${scope ? ' · ' + scope : ''}`} sub={`${rows.length} shown · click a row for full details`} flush>
        <div className="table-wrap"><table className="table">
          <thead><tr><th className="rank-col">#</th><th>Instructor</th><th>Department</th><th>Programs</th><th>Status</th><th>Students</th><th>Department</th><th>Self</th><th>Overall</th><th /></tr></thead>
          <tbody>
            {pageRows.map(({ t, sc, rank }) => (
              <tr key={t.id} className="clickable" onClick={() => setOpen(t.id)}>
                <td className="rank-col">{rank ? <span className={'rank-n ' + (['gold', 'silver', 'bronze'][rank - 1] || 'plain')}>{rank}</span> : <span className="muted">—</span>}</td>
                <td><div className="person"><Avatar name={t.name} size={30} /><b>{t.name}</b></div></td>
                <td>{t.dept}</td>
                <td>{(t.programs || []).map(programName).join(', ') || '—'}</td>
                <td>{empLabel(t.employment)}</td>
                <td><Score v={sc.student.v} /></td><td><Score v={sc.dept.v} /></td><td><Score v={sc.self.v} /></td>
                <td><Score v={sc.overall} /></td>
                <td><EyeBtn onClick={() => setOpen(t.id)} /></td>
              </tr>
            ))}
          </tbody>
        </table></div>
        {!rows.length && <Empty icon="users" text="No instructors match." />}
        <Pager pager={pager} />
      </Panel>
      {cur && (
        <div className="modal-back" onMouseDown={(e) => e.target === e.currentTarget && setOpen(null)}>
          <div className="modal wide" role="dialog" aria-label={cur.name}>
            <div className="modal-head"><h2>{cur.name}</h2><button type="button" className="x" aria-label="Close" onClick={() => setOpen(null)}>×</button></div>
            <div className="modal-body">
              <ResultsView trainer={cur} manage profile={(
                <div className="profile-card">
                  <Avatar name={cur.name} size={64} />
                  <h3>{cur.name}</h3>
                  <span className="chip">{cur.dept}</span>
                  <div className="pc-tags">{(cur.programs || []).map((id) => <span key={id} className="pc-tag">{programName(id)}</span>)}<span className="pc-tag alt">{empLabel(cur.employment)}</span></div>
                  <ul>
                    {[['Email', cur.email], ['Phone', cur.phone], ['Sex', cur.sex]]
                      .map(([k, v]) => <li key={k}><small>{k}</small><span>{v || '—'}</span></li>)}
                  </ul>
                </div>
              )} />
            </div>
            <div className="modal-foot"><button className="btn" onClick={() => setOpen(null)}>Close</button></div>
          </div>
        </div>
      )}
    </>
  )
}

/* ---------- student ---------- */

function StudentForm() {
  const { user, addStudentEval, sections, trainers: allTrainers, units: allUnits, fieldsOf, programs, criteriaOf } = useStore()
  const prog = programs.find((p) => p.id === user.programId)
  const blank = { trainerId: '', unitId: '', field: '', section: '', level: '', year: '', semester: '', ratings: {}, comment: '' }
  const [f, setF] = useState(blank)
  const [done, setDone] = useState(false)
  const set = (k) => (v) => setF((s) => ({ ...s, [k]: v }))
  // A student login is tied to one program and one department: only those trainers and courses appear.
  const trainers = allTrainers.filter((t) => t.active && t.dept === user.dept && (t.programs || []).includes(prog.id))
  const units = allUnits.filter((u) => u.dept === user.dept && u.program === prog.id)
  const criteria = criteriaOf(prog.id, 'student')
  const total = criteria.length
  const answered = criteria.filter((c) => f.ratings[c.id]).length

  if (done) return <Success title="Thank you for your feedback" text="Your evaluation was submitted anonymously. The department head reviews it before it counts towards the instructor’s result." onAgain={() => { setDone(false); setF(blank) }} />

  return (
    <form onSubmit={(e) => {
      e.preventDefault()
      if (!total || answered < total) return
      addStudentEval({ ...f, program: prog.id, dept: user.dept, level: Number(f.level), ratings: Object.fromEntries(criteria.map((c) => [c.id, f.ratings[c.id]])) })
      setDone(true)
    }}>
      <p className="subtle-note"><Icon name="shield" size={15} /> Anonymous · {prog.name} · {user.dept}</p>
      {total > 0 && <Progress done={answered} total={total} />}
      <Panel title="1 · Class details" sub={`Tell us which ${prog.unitLabel.toLowerCase()} and instructor you are evaluating.`}>
        <div className="grid2">
          <Field label="Program"><input value={prog.name} disabled /></Field>
          <Field label="Department"><input value={user.dept} disabled /></Field>
          <Field label="Instructor being evaluated"><Select value={f.trainerId} onChange={set('trainerId')} options={trainers.map((t) => [t.id, t.name])} /></Field>
          <Field label={prog.unitLabel} hint={units.length ? undefined : `No ${prog.unitLabel.toLowerCase()}s have been added for ${prog.name} in ${user.dept} yet. Please tell the department or administrator.`}><Select value={f.unitId} onChange={set('unitId')} options={units.map((u) => [u.id, u.title])} placeholder={units.length ? 'Select…' : 'None added yet'} /></Field>
          <Field label="Field of profession"><Select value={f.field} onChange={set('field')} options={fieldsOf(user.dept)} /></Field>
          <Field label="Section"><Select value={f.section} onChange={set('section')} options={sections.map((x) => x.name)} /></Field>
        </div>
        <div className="grid3">
          <Field label={prog.levelLabel}><Select value={f.level} onChange={set('level')} options={prog.levels} /></Field>
          <Field label="Academic year"><Select value={f.year} onChange={set('year')} options={YEARS} /></Field>
          <Field label="Semester"><Select value={f.semester} onChange={set('semester')} options={SEMESTERS} /></Field>
        </div>
      </Panel>
      <Panel title="2 · Rate your instructor" sub="1 = Very poor, 5 = Excellent.">
        {!total ? <NoCriteria what="evaluation" /> : <CriteriaQuestions criteria={criteria} values={f.ratings} onChange={set('ratings')} />}
      </Panel>
      <Panel title="3 · Additional comments">
        <Field label="Anything else you would like to share?" required={false}>
          <textarea rows={4} placeholder="Optional" value={f.comment} onChange={(e) => set('comment')(e.target.value)} />
        </Field>
        <div className="form-actions">
          {total > 0 && answered < total && <span className="hint">Answer all {total} questions to submit.</span>}
          <button className="btn primary" disabled={!total || answered < total}>Submit evaluation</button>
        </div>
      </Panel>
    </form>
  )
}

/* ---------- department head ---------- */

// Student evaluations of the head's instructors. They are anonymous and count only once approved.
function StudentApprovals() {
  const { user, allStudentEvals, updateEvaluation, trainers, trainerName, unitTitle, programName } = useStore()
  const [filter, setFilter] = useState('pending')
  const [q, setQ] = useState('')
  const [year, setYear] = useState('')
  const [sem, setSem] = useState('')
  const [open, setOpen] = useState(null)
  const mineAll = allStudentEvals.filter((e) => trainers.find((t) => t.id === e.trainerId)?.dept === user.dept)
  const list = mineAll.filter((e) => (filter === 'all' || e.status === filter) && (!year || e.year === year) && (!sem || e.semester === sem) &&
    hit(q, trainerName(e.trainerId), unitTitle(e.unitId), e.section || ''))
    .sort((a, b) => (b.date || '').localeCompare(a.date || ''))
  const pg = usePaged(list, 10)
  const count = (st) => mineAll.filter((e) => st === 'all' || e.status === st).length
  const decide = (e, status) => updateEvaluation('student', e.id, { status })
  return (
    <Panel title="Student evaluation review queue" sub={`${user.dept} department · responses are anonymous and count only once approved`} right={
      <div className="tabs">{['pending', 'approved', 'rejected', 'all'].map((st) => (
        <button key={st} className={filter === st ? 'on' : ''} onClick={() => setFilter(st)}>{st}<em>{count(st)}</em></button>
      ))}</div>
    }>
      <div className="toolbar">
        <Search value={q} onChange={setQ} placeholder="Search instructor, course or section…" />
        <Period year={year} setYear={setYear} sem={sem} setSem={setSem} />
        <ClearBtn active={q || year || sem} onClick={() => { setQ(''); setYear(''); setSem('') }} />
      </div>
      {!list.length && <Empty icon="check" text="Nothing to review here." />}
      {list.length > 0 && (
        <div className="table-wrap flush-x"><table className="table">
          <thead><tr><th>Instructor</th><th>Date</th><th>Program</th><th>Course · section</th><th>Period</th><th>Score</th><th>Status</th><th>Actions</th></tr></thead>
          <tbody>
            {pg.rows.map((e) => (
              <Fragment key={e.id}>
                <tr>
                  <td><div className="person"><Avatar name={trainerName(e.trainerId)} size={30} /><b>{trainerName(e.trainerId)}</b></div></td>
                  <td>{e.date}</td><td>{programName(e.program)}</td>
                  <td>{e.unitId ? unitTitle(e.unitId) : '—'}{e.section ? ` · ${e.section}` : ''}</td><td>{e.year} · Sem {e.semester}</td>
                  <td><Score v={avg(e.ratings)} /></td><td><Badge status={e.status || 'approved'} /></td>
                  <td className="actions">
                    <IconBtn icon={open === e.id ? 'eyeOff' : 'eye'} label={open === e.id ? 'Hide details' : 'View details'} onClick={() => setOpen(open === e.id ? null : e.id)} />
                    {e.status !== 'approved' && <IconBtn icon="check" label="Approve" tone="good" onClick={() => decide(e, 'approved')} />}
                    {e.status !== 'rejected' && <IconBtn icon="x" label="Reject" tone="red" onClick={() => decide(e, 'rejected')} />}
                  </td>
                </tr>
                {open === e.id && (
                  <tr className="expand"><td colSpan="8">
                    <CriteriaReadout rec={e} type="student" />
                    {e.comment && <blockquote>“{e.comment}”<small>Student comment</small></blockquote>}
                  </td></tr>
                )}
              </Fragment>
            ))}
          </tbody>
        </table></div>
      )}
      <Pager pager={pg.pager} sizes={[10, 25, 50]} />
    </Panel>
  )
}

// The head's review page: instructor self-evaluations and student evaluations.
function ApprovalsPage() {
  const { user, selfEvals, allStudentEvals, trainers } = useStore()
  const [kind, setKind] = useState('student')
  const inDept = (e) => trainers.find((t) => t.id === e.trainerId)?.dept === user.dept
  const nStu = allStudentEvals.filter((e) => e.status === 'pending' && inDept(e)).length
  const nSelf = selfEvals.filter((e) => e.status === 'pending' && inDept(e)).length
  return (
    <>
      <div className="seg" role="tablist" style={{ marginBottom: 16 }}>
        <button type="button" className={kind === 'student' ? 'on' : ''} onClick={() => setKind('student')}>Student evaluations{nStu ? ` (${nStu} pending)` : ''}</button>
        <button type="button" className={kind === 'self' ? 'on' : ''} onClick={() => setKind('self')}>Instructor self-evaluations{nSelf ? ` (${nSelf} pending)` : ''}</button>
      </div>
      {kind === 'student' ? <StudentApprovals /> : <Approvals />}
    </>
  )
}

function Approvals() {
  const { user, selfEvals, review, trainers, trainerName, unitTitle, userOf, programName } = useStore()
  const [notes, setNotes] = useState({})
  const [filter, setFilter] = useState('pending')
  const [q, setQ] = useState('')
  const [year, setYear] = useState('')
  const [sem, setSem] = useState('')
  const [open, setOpen] = useState(null)
  const mineAll = selfEvals.filter((e) => trainers.find((t) => t.id === e.trainerId)?.dept === user.dept)
  const list = mineAll.filter((e) => (filter === 'all' || e.status === filter) && (!year || e.year === year) && (!sem || e.semester === sem) &&
    hit(q, trainerName(e.trainerId), userOf(e.trainerId)?.phone || '', unitTitle(e.unitId)))
  const apPg = usePaged(list, 10)
  const count = (s) => mineAll.filter((e) => s === 'all' || e.status === s).length
  const cur = open && mineAll.find((e) => e.id === open)
  return (
    <Panel title="Self-evaluation review queue" sub={`${user.dept} department`} right={
      <div className="tabs">{['pending', 'approved', 'rejected', 'all'].map((s) => (
        <button key={s} className={filter === s ? 'on' : ''} onClick={() => setFilter(s)}>{s}<em>{count(s)}</em></button>
      ))}</div>
    }>
      <div className="toolbar">
        <Search value={q} onChange={setQ} placeholder="Search instructor, phone or unit…" />
        <Period year={year} setYear={setYear} sem={sem} setSem={setSem} />
        <ClearBtn active={q || year || sem} onClick={() => { setQ(''); setYear(''); setSem('') }} />
      </div>
      {!list.length && <Empty icon="check" text="Nothing to review here." />}
      {list.length > 0 && (
        <div className="table-wrap flush-x"><table className="table">
          <thead><tr><th>Instructor</th><th>Program</th><th>Unit / course</th><th>Period</th><th>Score</th><th>Status</th><th>Actions</th></tr></thead>
          <tbody>
            {apPg.rows.map((e) => (
              <tr key={e.id} className="clickable" onClick={() => setOpen(e.id)}>
                <td><div className="person"><Avatar name={trainerName(e.trainerId)} size={30} /><b>{trainerName(e.trainerId)}</b></div></td>
                <td>{programName(e.program)}</td><td>{unitTitle(e.unitId)}</td><td>{e.year} · Sem {e.semester}</td>
                <td><Score v={avg(e.ratings)} /></td><td><Badge status={e.status} /></td>
                <td className="actions" onClick={(ev) => ev.stopPropagation()}>
                  <IconBtn icon="eye" label={e.status === 'pending' ? 'Review' : 'View details'} onClick={() => setOpen(e.id)} />
                  {e.status === 'pending' && <>
                    <IconBtn icon="check" label="Approve" tone="good" onClick={() => review(e.id, 'approved', '')} />
                    <IconBtn icon="x" label="Reject" tone="red" onClick={() => review(e.id, 'rejected', '')} />
                  </>}
                </td>
              </tr>
            ))}
          </tbody>
        </table></div>
      )}
      {cur && (
        <div className="modal-back" onMouseDown={(ev) => ev.target === ev.currentTarget && setOpen(null)}>
          <div className="modal dept-modal" role="dialog" aria-label="Self-evaluation">
            <div className="modal-head"><h2>Self-evaluation</h2><button type="button" className="x" aria-label="Close" onClick={() => setOpen(null)}>×</button></div>
            <div className="modal-body">
              <div className="dd-head">
                <Avatar name={trainerName(cur.trainerId)} size={52} />
                <div><h3>{trainerName(cur.trainerId)}</h3><p>{programName(cur.program)} · {unitTitle(cur.unitId)} · {cur.year} · Sem {cur.semester}</p></div>
                <span style={{ marginLeft: 'auto', display: 'flex', gap: 8, alignItems: 'center' }}><Score v={avg(cur.ratings)} /><Badge status={cur.status} /></span>
              </div>
              <CriteriaReadout rec={cur} type="self" />
              {cur.comment && <blockquote>“{cur.comment}”<small>Instructor reflection</small></blockquote>}
              {cur.status === 'pending'
                ? <textarea rows={2} placeholder="Add a note for the instructor (optional)" value={notes[cur.id] || ''} onChange={(ev) => setNotes({ ...notes, [cur.id]: ev.target.value })} />
                : <p className="muted">Decision note: {cur.headNote || '—'}</p>}
            </div>
            <div className="modal-foot">
              <button className="btn" onClick={() => setOpen(null)}>Close</button>
              {cur.status === 'pending' && <>
                <button className="btn danger" onClick={() => { review(cur.id, 'rejected', notes[cur.id] || ''); setOpen(null) }}>Reject</button>
                <button className="btn success" onClick={() => { review(cur.id, 'approved', notes[cur.id] || ''); setOpen(null) }}>Approve</button>
              </>}
            </div>
          </div>
        </div>
      )}
      <Pager pager={apPg.pager} sizes={[10, 25, 50]} />
    </Panel>
  )
}

/* ---------- dashboards ---------- */

function DeptEvalPage() {
  const [dupErr, setDupErr] = useState('')
  const { user, trainers, deptEvals, addDeptEval, trainerName, programs, criteriaOf, programName } = useStore()
  const mine = trainers.filter((t) => t.active && t.dept === user.dept)
  const blank = { trainerId: '', program: '', year: '', semester: '', ratings: {}, comment: '' }
  const [f, setF] = useState(blank)
  const [saved, setSaved] = useState(false)
  const set = (k) => (v) => setF((s) => ({ ...s, [k]: v }))
  const trainer = mine.find((t) => t.id === f.trainerId)
  const progOptions = programs.filter((p) => (trainer?.programs || []).includes(p.id))
  const criteria = criteriaOf(f.program, 'dept')
  const total = criteria.length
  const answered = criteria.filter((c) => f.ratings[c.id]).length
  const [q, setQ] = useState('')
  const [hy, setHy] = useState('')
  const [hs, setHs] = useState('')
  const history = deptEvals.filter((e) => mine.some((t) => t.id === e.trainerId) && (!hy || e.year === hy) && (!hs || e.semester === hs) &&
    hit(q, trainerName(e.trainerId), mine.find((t) => t.id === e.trainerId)?.phone || '', programName(e.program), e.comment || ''))
  const hp = usePaged(history, 10)
  return (
    <>
      <form onSubmit={(e) => {
        e.preventDefault()
        if (!total || answered < total) return
        const r = addDeptEval({ ...f, headId: user.id, ratings: Object.fromEntries(criteria.map((c) => [c.id, f.ratings[c.id]])) })
        if (r) { setDupErr(r); setSaved(false); window.scrollTo({ top: 0, behavior: 'smooth' }); return }
        setDupErr('')
        setF(blank); setSaved(true)
      }}>
        {dupErr && <div className="notice err">{dupErr}</div>}
        {saved && <div className="notice ok"><Icon name="check" size={18} /> Evaluation saved. The instructor can now see it in their results.</div>}
        {total > 0 && <Progress done={answered} total={total} />}
        <Panel title="1 · Who are you evaluating?" sub={`Instructors in the ${user.dept} department.`}>
          <div className="grid2">
            <Field label="Instructor"><Select value={f.trainerId} onChange={(v) => { setSaved(false); const t = mine.find((x) => x.id === v); setF((s) => ({ ...s, trainerId: v, program: t?.programs?.length === 1 ? t.programs[0] : '', ratings: {} })) }} options={mine.map((t) => [t.id, t.name])} /></Field>
            <Field label="Program"><Select value={f.program} onChange={(v) => setF((s) => ({ ...s, program: v, ratings: {} }))} options={progOptions.map((p) => [p.id, p.name])} placeholder={f.trainerId ? 'Select…' : 'Choose an instructor first'} /></Field>
            <Field label="Academic year"><Select value={f.year} onChange={set('year')} options={YEARS} /></Field>
            <Field label="Semester"><Select value={f.semester} onChange={set('semester')} options={SEMESTERS} /></Field>
          </div>
        </Panel>
        <Panel title="2 · Department evaluation" sub="1 = Very poor, 5 = Excellent.">
          {!f.program ? <Empty icon="list" text="Choose an instructor and program to see the checklist." /> : !total ? <NoCriteria what="department evaluation" /> : (
            <CriteriaQuestions criteria={criteria} values={f.ratings} onChange={set('ratings')} />
          )}
        </Panel>
        <Panel title="3 · Comments">
          <Field label="Remarks for the instructor" required={false}><textarea rows={3} value={f.comment} onChange={(e) => set('comment')(e.target.value)} /></Field>
          <div className="form-actions">
            {total > 0 && answered < total && <span className="hint">Answer all {total} questions to submit.</span>}
            <button className="btn primary" disabled={!total || answered < total}>Submit evaluation</button>
          </div>
        </Panel>
      </form>
      <Panel title="Evaluations you have submitted" flush>
        <div className="toolbar pad">
          <Search value={q} onChange={setQ} placeholder="Search instructor, phone, program or remark…" />
          <Period year={hy} setYear={setHy} sem={hs} setSem={setHs} />
          <ClearBtn active={q || hy || hs} onClick={() => { setQ(''); setHy(''); setHs('') }} />
        </div>
        {!history.length ? <Empty text="No evaluations found." /> : (
          <div className="table-wrap"><table className="table">
            <thead><tr><th>Date</th><th>Instructor</th><th>Program</th><th>Period</th><th>Score</th></tr></thead>
            <tbody>{hp.rows.map((e) => <tr key={e.id}><td>{e.date}</td><td><b>{trainerName(e.trainerId)}</b></td><td>{programName(e.program)}</td><td>{e.year} · Sem {e.semester}</td><td><Score v={avg(e.ratings)} /></td></tr>)}</tbody>
          </table></div>
        )}
        <Pager pager={hp.pager} />
      </Panel>
    </>
  )
}

// ---- small dependency-free charts ----
const BAND_COLORS = { Excellent: '#16a34a', 'Very good': '#65a30d', Good: '#f59e0b', Satisfactory: '#fb923c', 'Needs improvement': '#dc2626' }
const bandOf = (v) => gradeLabel(v)

function BarList({ items, max = 5 }) {
  return (
    <div className="barlist">
      {items.map((it) => (
        <div key={it.label} className="bar-row">
          <span className="bar-l" title={it.label}>{it.label}</span>
          <span className="meter"><i className={tone(it.value)} style={{ width: `${Math.min(100, (it.value / max) * 100)}%` }} /></span>
          <b>{it.value ? it.value.toFixed(2) : '—'}</b>
          {it.note && <small>{it.note}</small>}
        </div>
      ))}
    </div>
  )
}

function Donut({ parts, center, sub }) {
  const total = parts.reduce((a, x) => a + x.value, 0)
  const segs = []
  parts.reduce((from, x) => {
    if (x.value) segs.push(`${x.color} ${(from / total) * 100}% ${((from + x.value) / total) * 100}%`)
    return from + x.value
  }, 0)
  const stops = total ? segs.join(', ') : '#e8edf3 0 100%'
  return (
    <div className="donut-wrap">
      <div className="donut" style={{ background: `conic-gradient(${stops})` }} role="img" aria-label={parts.map((x) => `${x.label}: ${x.value}`).join(', ')}>
        <div><b>{center}</b><small>{sub}</small></div>
      </div>
      <ul className="legend">
        {parts.map((x) => <li key={x.label}><i style={{ background: x.color }} />{x.label}<b>{x.value}</b></li>)}
      </ul>
    </div>
  )
}

function Columns({ values, labels, colors }) {
  const m = Math.max(...values, 1)
  return (
    <div className="cols-chart">
      {values.map((v, i) => (
        <div key={i} className="col-c">
          <b>{v}</b>
          <span style={{ height: `${Math.max((v / m) * 100, v ? 4 : 0)}%`, background: colors[i] }} />
          <small>{labels[i]}</small>
        </div>
      ))}
    </div>
  )
}

function TrendLine({ points }) {
  const W = 360, H = 130, P = 22
  const xs = (i) => P + (points.length === 1 ? (W - 2 * P) / 2 : (i * (W - 2 * P)) / (points.length - 1))
  const ys = (v) => H - P - ((v - 1) / 4) * (H - 2 * P)
  const path = points.map((p, i) => `${i ? 'L' : 'M'}${xs(i)},${ys(p.v)}`).join(' ')
  return (
    <svg viewBox={`0 0 ${W} ${H + 18}`} className="trend" role="img" aria-label="Average rating by semester">
      {[1, 3, 5].map((g) => <g key={g}><line x1={P} x2={W - P} y1={ys(g)} y2={ys(g)} stroke="#e8edf3" /><text x="2" y={ys(g) + 4} fontSize="10" fill="#94a3b8">{g}</text></g>)}
      {points.length > 1 && <path d={`${path} L${xs(points.length - 1)},${H - P} L${xs(0)},${H - P} Z`} fill="rgba(37,99,235,.10)" />}
      {points.length > 1 && <path d={path} fill="none" stroke="#2563eb" strokeWidth="2.5" strokeLinejoin="round" />}
      {points.map((p, i) => <g key={p.label}><circle cx={xs(i)} cy={ys(p.v)} r="4.5" fill="#2563eb" /><text x={xs(i)} y={ys(p.v) - 9} textAnchor="middle" fontSize="11" fontWeight="700" fill="#0f172a">{p.v.toFixed(2)}</text><text x={xs(i)} y={H + 12} textAnchor="middle" fontSize="10" fill="#64748b">{p.label}</text></g>)}
    </svg>
  )
}

function Dashboard({ dept }) {
  const { selfEvals, studentEvals, deptEvals, allStudentEvals, trainers: all, deptNames, programs } = useStore()
  const [year, setYear] = useState('')
  const [sem, setSem] = useState('')
  const [q, setQ] = useState('')
  const [dp, setDp] = useState('')
  const [pg, setPg] = useState('')
  const [topBy, setTopBy] = useState('overall')
  const trainers = all.filter((t) => t.active && (!dept || t.dept === dept))
  const ids = new Set(trainers.map((t) => t.id))
  const inScope = (e) => ids.has(e.trainerId) && (!year || e.year === year) && (!sem || e.semester === sem) && (!pg || e.program === pg)
  const S = studentEvals.filter(inScope), D = deptEvals.filter(inScope), SE = selfEvals.filter(inScope)
  const rows = trainers.map((t) => ({ t, sc: trainerScores(t.id, { studentEvals: S, deptEvals: D, selfEvals: SE }), n: S.filter((e) => e.trainerId === t.id).length }))
  const scored = rows.filter((r) => r.sc.overall)
  const overall = mean(scored.map((r) => r.sc.overall))
  const shown = rows.filter((r) => (!dp || r.t.dept === dp) && hit(q, r.t.name, r.t.phone || '', r.t.email, r.t.dept))
  const ranked = [...scored].sort((a, b) => b.sc.overall - a.sc.overall)
  const waitingSelf = selfEvals.filter((e) => e.status === 'pending' && ids.has(e.trainerId)).length
  const waitingStudent = allStudentEvals.filter((e) => e.status === 'pending' && ids.has(e.trainerId)).length
  const evaluatedPct = trainers.length ? Math.round((scored.length / trainers.length) * 100) : 0
  const dist = [1, 2, 3, 4, 5].map((n) => S.reduce((a, e) => a + Object.values(e.ratings).filter((v) => v === n).length, 0))
  const bands = Object.keys(BAND_COLORS).map((label) => ({ label, color: BAND_COLORS[label], value: scored.filter((r) => bandOf(r.sc.overall) === label).length }))
  const byDept = (dept ? [dept] : deptNames).map((d) => ({ label: d, value: mean(scored.filter((r) => r.t.dept === d).map((r) => r.sc.overall)), note: `${rows.filter((r) => r.t.dept === d).length} instructors` }))
  const byProgram = programs.map((p) => ({ label: p.name, value: mean([...S, ...D].filter((e) => e.program === p.id).map((e) => avg(e.ratings))), note: `${S.filter((e) => e.program === p.id).length} responses` })).filter((x) => x.value)
  const byEmp = ['Fulltime', 'Part-time'].map((k) => ({ label: k === 'Fulltime' ? 'Full-time' : 'Part-time', value: mean(scored.filter((r) => r.t.employment === k).map((r) => r.sc.overall)), note: `${rows.filter((r) => r.t.employment === k).length} instructors` }))
  const periods = [...new Set([...studentEvals, ...deptEvals].filter((e) => ids.has(e.trainerId) && (!pg || e.program === pg)).map((e) => `${e.year}|${e.semester}`))].sort()
  const trend = periods.map((k) => { const [y, sm] = k.split('|'); const list = [...studentEvals, ...deptEvals].filter((e) => ids.has(e.trainerId) && e.year === y && e.semester === sm && (!pg || e.program === pg)); return { label: `${y} · ${sm}`, v: mean(list.map((e) => avg(e.ratings))) } })
  const activity = [['Student responses', S.length, '#2563eb'], ['Department evaluations', D.length, '#7c3aed'], ['Self evaluations', SE.length, '#0ea5e9']]
  const actMax = Math.max(...activity.map((a) => a[1]), 1)

  const exportCsv = () => {
    const head = ['Instructor', 'Department', 'Employment', 'Student responses', 'Student avg', 'Department avg', 'Self avg', 'Overall']
    const lines = [head, ...rows.map((r) => [r.t.name, r.t.dept, r.t.employment || '', r.n, r.sc.student.v.toFixed(2), r.sc.dept.v.toFixed(2), r.sc.self.v.toFixed(2), r.sc.overall.toFixed(2)])]
    const blob = new Blob([lines.map((l) => l.map((c) => `"${c}"`).join(',')).join('\n')], { type: 'text/csv' })
    const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: 'instructor-evaluation-summary.csv' })
    a.click()
    URL.revokeObjectURL(a.href)
  }
  const person = (r) => <div className="person"><Avatar name={r.t.name} size={30} /><b>{r.t.name}</b></div>
  // Top 10: either over the filtered period (overall) or only the most recent semester with results.
  const lastKey = periods[periods.length - 1]
  const [ly, ls] = lastKey ? lastKey.split('|') : []
  const inLast = (e) => ids.has(e.trainerId) && e.year === ly && e.semester === ls && (!pg || e.program === pg)
  const topSource = topBy === 'last'
    ? shown.map((r) => ({ ...r, sc: trainerScores(r.t.id, { studentEvals: studentEvals.filter(inLast), deptEvals: deptEvals.filter(inLast), selfEvals: selfEvals.filter(inLast) }), n: studentEvals.filter((e) => inLast(e) && e.trainerId === r.t.id).length }))
    : shown
  const top = topSource.filter((r) => r.sc.overall).sort((a, b) => b.sc.overall - a.sc.overall || b.n - a.n).slice(0, 10)

  return (
    <>
      <div className="toolbar">
        <Search value={q} onChange={setQ} placeholder="Search instructor name, phone, department…" />
        {!dept && <Pick value={dp} onChange={setDp} label="Department" options={deptNames} />}
        <Pick value={pg} onChange={setPg} label="Program" options={programs.map((x) => [x.id, x.name])} />
        <Period year={year} setYear={setYear} sem={sem} setSem={setSem} />
        <ClearBtn active={q || dp || pg || year || sem} onClick={() => { setQ(''); setDp(''); setPg(''); setYear(''); setSem('') }} />
        <span className="spacer" />
        <IconBtn icon="download" label="Export CSV" tone="tb" onClick={exportCsv} />
      </div>

      <div className="hero-stats">
        <div className="hero-main">
          <small>Overall performance</small>
          <div className="hero-v">{overall ? overall.toFixed(2) : '—'}<span> / 5</span></div>
          <div className="hero-g">{gradeLabel(overall)}{overall ? ` · ${Math.round((overall / 5) * 100)}%` : ''}</div>
          <Meter v={overall} />
          <p>Weighted from students {WEIGHTS.student}%, department {WEIGHTS.dept}% and self {WEIGHTS.self}%.</p>
        </div>
        <div className="hero-grid">
          <Kpi icon="users" label="Active instructors" value={trainers.length} />
          <Kpi icon="check" label="Instructors evaluated" value={`${evaluatedPct}%`} accent="green" />
          <Kpi icon="edit" label="Student responses" value={S.length} accent="violet" />
          <Kpi icon="clock" label="Waiting for approval" value={waitingSelf + waitingStudent} accent="amber" />
        </div>
      </div>

      <div className="cols three">
        <Panel title="Performance bands" sub="Instructors by overall result">
          <Donut parts={bands} center={scored.length} sub="instructors scored" />
        </Panel>
        <Panel title="Rating distribution" sub="Every student answer, 1 to 5">
          <Columns values={dist} labels={['1', '2', '3', '4', '5']} colors={['#dc2626', '#fb923c', '#f59e0b', '#84cc16', '#16a34a']} />
        </Panel>
        <Panel title="Evaluation activity" sub="Submissions in scope">
          <div className="barlist">
            {activity.map(([label, n, color]) => (
              <div key={label} className="bar-row act"><span className="bar-l">{label}</span><span className="meter"><i style={{ width: `${(n / actMax) * 100}%`, background: color }} /></span><b>{n}</b></div>
            ))}
          </div>
        </Panel>
      </div>

      <div className="cols three">
        <Panel title={dept ? 'Department result' : 'Result by department'} sub="Average overall score"><BarList items={byDept} /></Panel>
        <Panel title="Result by program" sub="Students and department combined">
          {byProgram.length ? <BarList items={byProgram} /> : <Empty icon="chart" text="No evaluations yet." />}
        </Panel>
        <Panel title="Full-time and part-time" sub="Average overall score"><BarList items={byEmp} /></Panel>
      </div>

      <div className="cols">
        <Panel title="Trend by semester" sub="Average rating from students and the department">
          {trend.length ? <TrendLine points={trend} /> : <Empty icon="chart" text="No evaluations yet." />}
        </Panel>
        <div className="cols two-lists">
          <Panel title="Top performers" sub="Highest overall result">
            {!ranked.length && <Empty icon="star" text="No data" />}
            {ranked.slice(0, 5).map((r, i) => <div key={r.t.id} className="rank"><span className="rank-n">{i + 1}</span>{person(r)}<Score v={r.sc.overall} /></div>)}
          </Panel>
          <Panel title="Needs attention" sub="Lowest overall result">
            {!ranked.length && <Empty icon="chart" text="No data" />}
            {[...ranked].reverse().slice(0, 5).map((r, i) => <div key={r.t.id} className="rank"><span className="rank-n plain">{i + 1}</span>{person(r)}<Score v={r.sc.overall} /></div>)}
          </Panel>
        </div>
      </div>

      <Panel title="Top 10 instructors" sub={topBy === 'last' ? (lastKey ? `Last semester: ${ly} · Semester ${ls}` : 'No semester results yet') : (year || sem ? `${year || 'All years'} · ${sem ? 'Semester ' + sem : 'all semesters'}` : 'Overall, all periods')} flush right={
        <div className="seg" role="tablist">
          <button type="button" className={topBy === 'overall' ? 'on' : ''} onClick={() => setTopBy('overall')}>Overall</button>
          <button type="button" className={topBy === 'last' ? 'on' : ''} onClick={() => setTopBy('last')}>Last semester</button>
        </div>
      }>
        <div className="table-wrap"><table className="table">
          <thead><tr><th className="rank-col">#</th><th>Instructor</th><th>Department</th><th>Status</th><th>Responses</th><th>Students</th><th>Department</th><th>Self</th><th>Overall</th></tr></thead>
          <tbody>
            {top.map((r, i) => (
              <tr key={r.t.id}>
                <td className="rank-col"><span className={'rank-n ' + (['gold', 'silver', 'bronze'][i] || 'plain')}>{i + 1}</span></td>
                <td>{person(r)}</td>
                <td>{r.t.dept}</td>
                <td>{empLabel(r.t.employment)}</td>
                <td>{r.n}</td>
                <td><Score v={r.sc.student.v} /></td><td><Score v={r.sc.dept.v} /></td><td><Score v={r.sc.self.v} /></td>
                <td><div className="inline-meter"><Meter v={r.sc.overall} /><Score v={r.sc.overall} /></div></td>
              </tr>
            ))}
          </tbody>
        </table></div>
        {!top.length && <Empty icon="star" text="No results yet for this selection." />}
      </Panel>
    </>
  )
}

// Confirmation text that lists everything deleting a department removes.
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`
function deptDeleteMsg(d, users, units, access) {
  const us = users.filter((u) => u.dept === d.name)
  const parts = [plural(us.filter((u) => u.role === 'trainer').length, 'instructor'), plural(us.filter((u) => u.role === 'head').length, 'head'),
    plural(units.filter((u) => u.dept === d.name).length, 'unit'), plural(access.filter((a) => a.dept === d.name).length, 'student login')]
  return `Delete the ${d.name} department? This also deletes ${parts.join(', ')}, and every evaluation of those instructors. This cannot be undone.`
}

function DepartmentManage({ d, onClose }) {
  const ask = useConfirm()
  const { users, units, updateDepartment, deleteDepartment, addUnit, deleteUnit, programs, programName, assignHead, unassignHead, addHeadFor, access } = useStore()
  const [name, setName] = useState(d.name)
  const [field, setField] = useState('')
  const [unit, setUnit] = useState('')
  const [up, setUp] = useState('all')
  const [msg, setMsg] = useState('')
  const [pickHead, setPickHead] = useState('')
  const [nh, setNh] = useState({ name: '', email: '', phone: '', password: '' })
  const [newHead, setNewHead] = useState(false)
  const members = users.filter((u) => u.dept === d.name)
  const head = members.find((u) => u.role === 'head' && u.active)
  const myUnits = units.filter((u) => u.dept === d.name)
  const spare = users.filter((u) => u.role === 'head' && !u.dept)
  const run = (res, after) => { setMsg(res || ''); if (!res && after) after() }
  return (
    <div className="modal-back" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal dept-modal" role="dialog" aria-label={`Manage ${d.name}`}>
        <div className="modal-head"><h2>Manage {d.name}</h2><button type="button" className="x" aria-label="Close" onClick={onClose}>×</button></div>
        <div className="modal-body dept-body">
          <div className="dsec">
          <div className="dsec-h"><span className="dsec-n">1</span><div><h4>Department head</h4><p>The head approves submissions and evaluates the instructors of this department.</p></div></div>
          <div className="head-box">
            {head ? (
              <div className="head-now"><Avatar name={head.name} size={40} /><span><b>{head.name}</b><small>{head.email} · {head.phone}</small></span>
                <button className="btn danger" onClick={() => ask(`Remove ${head.name} as head of ${d.name}? They keep their account and can be assigned again.`, { label: 'Remove head' }).then((ok) => ok && unassignHead(d.name))}>Remove head</button></div>
            ) : <p className="warn">No head is assigned yet. Approvals and department evaluations are blocked until you assign one.</p>}
            <div className="inline-form">
              <select value={pickHead} onChange={(e) => setPickHead(e.target.value)} aria-label="Unassigned head accounts">
                <option value="">{spare.length ? 'Choose an existing head account…' : 'No unassigned head accounts available'}</option>
                {spare.map((u) => <option key={u.id} value={u.id}>{u.name} · {u.email}</option>)}
              </select>
              <button className="btn" disabled={!pickHead} onClick={() => run(assignHead(d.name, pickHead), () => setPickHead(''))}>{head ? 'Make this person the head' : 'Assign as head'}</button>
              <button className="btn" onClick={() => setNewHead(!newHead)}>{newHead ? 'Cancel' : head ? '+ Register a new head instead' : '+ Register a new head'}</button>
            </div>
            {newHead && (
              <form className="head-new" onSubmit={(e) => { e.preventDefault(); run(addHeadFor(d.name, nh), () => { setNh({ name: '', email: '', phone: '', password: '' }); setNewHead(false) }) }}>
                <div className="grid2">
                  <Field label="Full name"><input value={nh.name} onChange={(e) => setNh({ ...nh, name: e.target.value })} required /></Field>
                  <Field label="Email address"><input type="email" value={nh.email} onChange={(e) => setNh({ ...nh, email: e.target.value })} required /></Field>
                  <Field label="Phone number"><input type="tel" pattern="[+0-9 ]{7,}" title="Digits only, e.g. 0911223344" value={nh.phone} onChange={(e) => setNh({ ...nh, phone: e.target.value })} required /></Field>
                  <Field label="Temporary password"><input minLength={4} value={nh.password} onChange={(e) => setNh({ ...nh, password: e.target.value })} required /></Field>
                </div>
                <button className="btn primary">{head ? `Replace ${head.name}` : 'Register and assign'}</button>
              </form>
            )}
          </div>
          </div>
          <div className="dsec">
          <div className="dsec-h"><span className="dsec-n">2</span><div><h4>Department name</h4><p>Changing the name updates the instructors, units and logins linked to it.</p></div></div>
          <div className="inline-form">
            <input value={name} onChange={(e) => setName(e.target.value)} />
            <button className="btn" onClick={() => run(updateDepartment(d.id, { name, fields: d.fields }))} disabled={!name.trim() || name === d.name}>Save name</button>
          </div>
          </div>
          <div className="dsec">
          <div className="dsec-h"><span className="dsec-n">3</span><div><h4>Fields of profession</h4><p>The areas of study offered in this department. Click × to remove one.</p></div></div>
          <div className="chips">
            {d.fields.map((f) => <span key={f} className="chip-x">{f}<button aria-label={`Remove ${f}`} onClick={() => ask(`Remove the field “${f}” from ${d.name}?`, { label: 'Remove' }).then((ok) => ok && run(updateDepartment(d.id, { name: d.name, fields: d.fields.filter((x) => x !== f) })))}>×</button></span>)}
            {!d.fields.length && <span className="muted">No fields added yet.</span>}
          </div>
          <form className="inline-form" onSubmit={(e) => { e.preventDefault(); const v = field.trim(); if (!v || d.fields.includes(v)) return; run(updateDepartment(d.id, { name: d.name, fields: [...d.fields, v] }), () => setField('')) }}>
            <input placeholder="Type a field, e.g. Accounting" value={field} onChange={(e) => setField(e.target.value)} />
            <button className="btn">+ Add field</button>
          </form>
          </div>
          <div className="dsec">
          <div className="dsec-h"><span className="dsec-n">4</span><div><h4>Units of competency / courses</h4><p>Each unit belongs to this department <b>and</b> one program. Students signing in for “program + {d.name}” only see the units listed under their program.</p></div></div>
          {programs.map((pr) => {
            const list = myUnits.filter((u) => u.program === pr.id)
            const login = access.find((a) => a.program === pr.id && a.dept === d.name)
            return (
              <div key={pr.id} className="unit-group">
                <h5>{pr.name} <small>{login ? `student login: ${login.username}${login.enabled ? '' : ' (closed)'}` : 'no student login yet'}</small><span className="unit-count">{list.length}</span></h5>
                <ul className="unit-list">
                  {list.map((u) => <li key={u.id}><span>{u.title}</span><IconBtn icon="trash" label="Remove unit" tone="red" onClick={() => ask(`Delete “${u.title}”? Evaluations that used it are kept but will no longer show it.`, { label: 'Delete' }).then((ok) => ok && run(deleteUnit(u.id)))} /></li>)}
                  {!list.length && <li className="muted">No {pr.unitLabel?.toLowerCase() || 'unit'}s yet for {pr.name} in this department.</li>}
                </ul>
              </div>
            )
          })}
          <form className="inline-form" onSubmit={(e) => { e.preventDefault(); run(addUnit(unit, d.name, up), () => setUnit('')) }}>
            <input placeholder="Type a unit of competency or course name" value={unit} onChange={(e) => setUnit(e.target.value)} />
            <select value={up} onChange={(e) => setUp(e.target.value)} aria-label="For which program"><option value="all">All programs</option>{programs.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select>
            <button className="btn">+ Add to {up === 'all' ? 'all programs' : programName(up)}</button>
          </form>
          </div>
          {msg && <p className="error">{msg}</p>}
          <div className="dept-danger">
            <div><b>Delete this department</b><small>Removes the department and its units. This cannot be undone.</small></div>
            <button className="btn danger" onClick={() => ask(deptDeleteMsg(d, users, units, access), { label: 'Delete department' }).then((ok) => ok && run(deleteDepartment(d.id), onClose))}>Delete department</button>
          </div>
        </div>
        <div className="modal-foot"><button className="btn" onClick={onClose}>Done</button></div>
      </div>
    </div>
  )
}

function Departments() {
  const { departments, users, units, access, programs, addDepartment, deleteDepartment } = useStore()
  const [name, setName] = useState('')
  const [fields, setFields] = useState('')
  const [progs, setProgs] = useState(() => programs.map((p) => p.id))
  const [err, setErr] = useState('')
  const [show, setShow] = useState(false)
  const [q, setQ] = useState('')
  const [headF, setHeadF] = useState('')
  const [manage, setManage] = useState(null)
  const ask = useConfirm()
  const managed = manage && departments.find((d) => d.id === manage)
  const submit = (e) => {
    e.preventDefault()
    const list = [...new Set(fields.split(',').map((x) => x.trim()).filter(Boolean))]
    const r = addDepartment(name, list, progs)
    setErr(r)
    if (!r) { setName(''); setFields(''); setProgs(programs.map((p) => p.id)); setShow(false) }
  }
  const headOf = (d) => users.find((u) => u.role === 'head' && u.active && u.dept === d.name)
  const shownDepts = departments.filter((d) =>
    (!headF || (headF === 'with') === !!headOf(d)) &&
    hit(q, d.name, d.fields, units.filter((u) => u.dept === d.name).map((u) => u.title), headOf(d)?.name || '', headOf(d)?.phone || ''))
  const deptPg = usePaged(shownDepts, 10)
  return (
    <>
      <div className="kpis">
        <Kpi icon="building" label="Departments" value={departments.length} />
        <Kpi icon="user" label="Instructors" value={users.filter((u) => u.role === 'trainer').length} accent="violet" />
        <Kpi icon="list" label="Units of competency" value={units.length} accent="green" />
        <Kpi icon="shield" label="Departments without a head" value={departments.filter((d) => !users.some((u) => u.role === 'head' && u.active && u.dept === d.name)).length} accent="amber" />
      </div>
      {show && (
        <div className="modal-back" onMouseDown={(e) => e.target === e.currentTarget && setShow(false)}>
          <form className="modal" onSubmit={submit}>
            <div className="modal-head"><h2>Register a department</h2><button type="button" className="x" aria-label="Close" onClick={() => setShow(false)}>×</button></div>
            <div className="modal-body">
            <div className="grid2">
              <Field label="Department name"><input value={name} onChange={(e) => setName(e.target.value)} required /></Field>
              <Field label="Fields of profession" required={false} hint="Separate with commas. You can add more later."><input placeholder="Accounting, Marketing" value={fields} onChange={(e) => setFields(e.target.value)} /></Field>
            </div>
            <Field label="Programs offered" required={false} hint="A student login is created for each program you tick.">
              <ProgramChecks value={progs} onChange={setProgs} />
            </Field>
            {err && <p className="error">{err}</p>}
            </div>
            <div className="modal-foot"><button type="button" className="btn" onClick={() => setShow(false)}>Cancel</button><button className="btn primary">Register department</button></div>
          </form>
        </div>
      )}
      <Panel title="Departments" sub={`${shownDepts.length} of ${departments.length} shown`} flush right={<button className="btn primary" onClick={() => { setErr(''); setShow(true) }}>+ Register department</button>}>
        <div className="toolbar pad">
          <Search value={q} onChange={setQ} placeholder="Search department, field, unit or head…" />
          <Pick value={headF} onChange={setHeadF} label="Head" options={[['with', 'Has a head'], ['without', 'No head']]} />
          <ClearBtn active={q || headF} onClick={() => { setQ(''); setHeadF('') }} />
        </div>
        <div className="table-wrap"><table className="table">
          <thead><tr><th>Department</th><th>Head</th><th>Instructors</th><th>Fields</th><th>Units / courses</th><th>Student logins</th><th>Actions</th></tr></thead>
          <tbody>
            {deptPg.rows.map((d) => {
              const head = headOf(d)
              const nT = users.filter((u) => u.role === 'trainer' && u.dept === d.name).length
              return (
                <tr key={d.id} className="clickable" onClick={() => setManage(d.id)}>
                  <td><div className="person"><span className="dept-ic"><Icon name="building" size={16} /></span><b>{d.name}</b></div></td>
                  <td>{head ? head.name : <span className="badge rejected">No head</span>}</td>
                  <td>{nT}</td>
                  <td>{d.fields.length}</td>
                  <td>{units.filter((u) => u.dept === d.name).length}</td>
                  <td>{access.filter((a) => a.dept === d.name).length}</td>
                  <td className="actions" onClick={(e) => e.stopPropagation()}>
                    <IconBtn icon="edit" label="Manage department" onClick={() => setManage(d.id)} />
                    <IconBtn icon="trash" label="Delete department" tone="red" onClick={() => ask(deptDeleteMsg(d, users, units, access), { label: 'Delete department' }).then((ok) => ok && deleteDepartment(d.id))} />
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table></div>
        {!shownDepts.length && <Empty icon="building" text="No departments match your search." />}
        <Pager pager={deptPg.pager} sizes={[10, 25, 50]} />
      </Panel>
      {managed && <DepartmentManage key={managed.id} d={managed} onClose={() => setManage(null)} />}
    </>
  )
}

function UserForm({ initial, onSave, onClose }) {
  const { deptNames } = useStore()
  const editing = !!initial
  const [f, setF] = useState(initial ?? { role: 'trainer', name: '', email: '', phone: '', password: '', dept: '', sex: '', employment: '', programs: [] })
  const [err, setErr] = useState('')
  const set = (k) => (v) => setF((s) => ({ ...s, [k]: v }))
  const needsDept = f.role !== 'admin'
  const submit = (e) => {
    e.preventDefault()
    const patch = { ...f }
    if (!needsDept) { delete patch.dept; delete patch.sex; delete patch.employment }
    if (f.role !== 'trainer') { delete patch.sex; delete patch.employment }
    if (f.role !== 'trainer') delete patch.programs
    else if (!(f.programs || []).length) { setErr('Select at least one program this instructor teaches.'); return }
    if (editing && !patch.password) delete patch.password
    const res = onSave(patch)
    if (res) setErr(res); else onClose()
  }
  return (
    <div className="modal-back" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <form className="modal" onSubmit={submit}>
        <div className="modal-head">
          <h2>{editing ? 'Edit user' : 'Register new user'}</h2>
          <button type="button" className="x" aria-label="Close" onClick={onClose}>×</button>
        </div>
        <div className="modal-body">
          <Field label="Role">
            <select value={f.role} disabled={editing} onChange={(e) => set('role')(e.target.value)}>
              {STAFF_ROLES.map(([k, l]) => <option key={k} value={k}>{l}</option>)}
            </select>
          </Field>
          <Field label="Full name"><input value={f.name} onChange={(e) => set('name')(e.target.value)} required /></Field>
          <div className="grid2">
            <Field label="Email address"><input type="email" value={f.email} onChange={(e) => set('email')(e.target.value)} required /></Field>
            <Field label="Phone number"><input type="tel" placeholder="09XXXXXXXX" pattern="[+0-9 ]{7,}" title="Digits only, e.g. 0911223344" value={f.phone || ''} onChange={(e) => set('phone')(e.target.value)} required /></Field>
          </div>
          <Field label={editing ? 'New password' : 'Temporary password'} required={!editing} hint={editing ? 'Leave blank to keep the current password.' : 'Share this with the user; they can use it to sign in.'}>
            <input type="text" minLength={4} value={f.password || ''} onChange={(e) => set('password')(e.target.value)} required={!editing} />
          </Field>
          {needsDept && <Field label="Department"><Select value={f.dept || ''} onChange={set('dept')} options={deptNames} /></Field>}
          {f.role === 'trainer' && (
            <div className="grid2">
              <Field label="Sex"><Select value={f.sex || ''} onChange={set('sex')} options={['Male', 'Female']} /></Field>
              <Field label="Employment status"><Select value={f.employment || ''} onChange={set('employment')} options={['Fulltime', 'Part-time']} /></Field>
            </div>
          )}
          {f.role === 'trainer' && (
            <Field label="Programs taught" hint="The instructor appears in student evaluations only for these programs.">
              <ProgramChecks value={f.programs || []} onChange={set('programs')} />
            </Field>
          )}
          {err && <p className="error">{err}</p>}
        </div>
        <div className="modal-foot">
          <button type="button" className="btn" onClick={onClose}>Cancel</button>
          <button className="btn primary">{editing ? 'Save changes' : 'Register user'}</button>
        </div>
      </form>
    </div>
  )
}

function AccessForm({ initial, onSave, onClose }) {
  const { programs, deptNames } = useStore()
  const [f, setF] = useState(initial ?? { program: '', dept: '', username: '', password: '' })
  const [err, setErr] = useState('')
  const set = (k) => (v) => setF((s) => ({ ...s, [k]: v }))
  return (
    <div className="modal-back" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <form className="modal" onSubmit={(e) => { e.preventDefault(); const r = onSave(f); if (r) setErr(r); else onClose() }}>
        <div className="modal-head"><h2>{initial ? 'Edit student login' : 'New student login'}</h2><button type="button" className="x" aria-label="Close" onClick={onClose}>×</button></div>
        <div className="modal-body">
          <div className="grid2">
            <Field label="Program"><Select value={f.program} onChange={set('program')} options={[...(initial ? [] : [['all', 'All programs']]), ...programs.map((p) => [p.id, p.name])]} /></Field>
            <Field label="Department"><Select value={f.dept} onChange={set('dept')} options={deptNames} /></Field>
          </div>
          {f.program === 'all' ? <p className="subtle-note">One login per program is created with the standard username and password (for example tvet-ict with the password tvet-ict-YEAR).</p> : <>
            <Field label="Username"><input value={f.username} onChange={(e) => set('username')(e.target.value)} required /></Field>
            <Field label="Password" hint="Shared with all students of this program and department."><input value={f.password} minLength={4} onChange={(e) => set('password')(e.target.value)} required /></Field>
          </>}
          {err && <p className="error">{err}</p>}
        </div>
        <div className="modal-foot"><button type="button" className="btn" onClick={onClose}>Cancel</button><button className="btn primary">{initial ? 'Save changes' : 'Create login'}</button></div>
      </form>
    </div>
  )
}

function SectionsPage() {
  const ask = useConfirm()
  const { sections, addSection, updateSection, deleteSection } = useStore()
  const [name, setName] = useState('')
  const [edit, setEdit] = useState(null) // { id, name }
  const [err, setErr] = useState('')
  const [q, setQ] = useState('')
  const rows = sections.filter((x) => hit(q, x.name))
  const pg = usePaged(rows, 10)
  const add = (e) => { e.preventDefault(); const r = addSection(name); setErr(r); if (!r) setName('') }
  const save = (e) => { e.preventDefault(); const r = updateSection(edit.id, edit.name); setErr(r); if (!r) setEdit(null) }
  return (
    <>
      <div className="kpis"><Kpi icon="list" label="Sections" value={sections.length} /></div>
      <Panel title="Sections" sub="Students pick one of these on the evaluation form. Renaming a section also updates past evaluations; deleting one keeps them." flush>
        <form className="inline-form pad" onSubmit={add}>
          <input placeholder="New section, e.g. 17-1RHA2" value={name} maxLength={64} onChange={(e) => setName(e.target.value)} />
          <button className="btn primary">+ Add section</button>
        </form>
        {err && <p className="error pad">{err}</p>}
        <div className="toolbar pad"><Search value={q} onChange={setQ} placeholder="Search sections…" /></div>
        <div className="table-wrap"><table className="table">
          <thead><tr><th>Section</th><th>Actions</th></tr></thead>
          <tbody>
            {pg.rows.map((x) => (
              <tr key={x.id}>
                <td>{edit?.id === x.id
                  ? <form className="inline-form" onSubmit={save}><input autoFocus value={edit.name} maxLength={64} onChange={(e) => setEdit({ ...edit, name: e.target.value })} /><button className="btn primary sm">Save</button><button type="button" className="btn sm" onClick={() => { setEdit(null); setErr('') }}>Cancel</button></form>
                  : <b>{x.name}</b>}</td>
                <td className="actions">
                  <IconBtn icon="edit" label="Rename section" onClick={() => { setErr(''); setEdit({ id: x.id, name: x.name }) }} />
                  <IconBtn icon="trash" label="Delete section" tone="red" onClick={() => ask(`Delete section “${x.name}”? Evaluations already submitted keep it, but students can no longer choose it.`, { label: 'Delete' }).then((ok) => ok && deleteSection(x.id))} />
                </td>
              </tr>
            ))}
          </tbody>
        </table></div>
        {!rows.length && <Empty icon="list" text={sections.length ? 'No sections match your search.' : 'No sections yet. Add the first one above.'} />}
        <Pager pager={pg.pager} sizes={[10, 25, 50]} />
      </Panel>
    </>
  )
}

function ProgramsPage() {
  const ask = useConfirm()
  const store = useStore()
  const { programs, access, users, units, criteria, deptNames, addAccess, updateAccess, setAccessOpen, deleteAccess, generateAccess, programName } = store
  const [msg, setMsg] = useState('')
  const [modal, setModal] = useState(null)
  const [view, setView] = useState(null)
  const [show, setShow] = useState(false)
  const [q, setQ] = useState('')
  const [pg, setPg] = useState('')
  const [dp, setDp] = useState('')
  const [st, setSt] = useState('')
  const rows = access.filter((a) => (!pg || a.program === pg) && (!dp || a.dept === dp) && (!st || (st === 'open') === a.enabled) && hit(q, a.username, a.dept, programName(a.program)))
  const accPg = usePaged(rows, 10)
  const missing = programs.length * deptNames.length - access.length
  const loginText = (a) => `${programName(a.program)} · ${a.dept} (student login)
Sign in: ${window.location.origin}/login
Username: ${a.username}
Password: ${a.password}`

  return (
    <>
      <div className="kpis">
        <Kpi icon="list" label="Programs" value={programs.length} />
        <Kpi icon="building" label="Departments" value={deptNames.length} accent="violet" />
        <Kpi icon="shield" label="Student logins" value={access.length} accent="green" />
        <Kpi icon="clock" label="Closed logins" value={access.filter((a) => !a.enabled).length} accent="amber" />
      </div>
      <Panel title="Programs" sub="The institution offers three programs: TVET, Degree and Masters. Each has its own criteria, courses and student logins. An instructor can teach one, two or all three.">
        {programs.map((p) => (
          <div key={p.id} className="prog-row">
            <div className="prog-main"><b>{p.name}</b>
              <small>Subjects: {p.unitLabel} · {p.levelLabel} {p.levels.join(', ')} · {users.filter((u) => (u.programs || []).includes(p.id)).length} instructors · {units.filter((u) => u.program === p.id).length} {p.unitLabel.toLowerCase()}s · {criteria.filter((c) => c.program === p.id).length} criteria</small></div>
          </div>
        ))}
        {msg && <p className="notice ok">{msg}</p>}
      </Panel>
      <Panel title="Student logins" flush right={
        <div className="row-actions">
          {missing > 0 && <button className="btn" onClick={() => setMsg(`${generateAccess()} login(s) generated.`)}><Icon name="key" size={16} /> Generate missing ({missing})</button>}
          <button className="btn primary" onClick={() => setModal('new')}>+ New login</button>
        </div>
      }>
        <div className="toolbar pad">
          <Search value={q} onChange={setQ} placeholder="Search username, program or department…" />
          <Pick value={pg} onChange={setPg} label="Program" options={programs.map((p) => [p.id, p.name])} />
          <Pick value={dp} onChange={setDp} label="Department" options={deptNames} />
          <Pick value={st} onChange={setSt} label="Status" options={[['open', 'Open'], ['closed', 'Closed']]} />
          <ClearBtn active={q || pg || dp || st} onClick={() => { setQ(''); setPg(''); setDp(''); setSt('') }} />
          <span className="spacer" />
          <IconBtn icon={show ? 'eyeOff' : 'eye'} label={show ? 'Hide passwords' : 'Show passwords'} tone="tb" onClick={() => setShow(!show)} />
          {rows.length > 0 && <CopyButton icon label={`Copy all ${rows.length} logins`} text={rows.map(loginText).join('\n\n')} />}
        </div>
        <div className="table-wrap"><table className="table">
          <thead><tr><th>Program</th><th>Department</th><th>Username</th><th>Password</th><th>Status</th><th>Actions</th></tr></thead>
          <tbody>
            {accPg.rows.map((a) => (
              <tr key={a.id} className={a.enabled ? '' : 'dim'}>
                <td><b>{programName(a.program)}</b></td><td>{a.dept}</td>
                <td><code>{a.username}</code></td><td><code>{show ? a.password : '••••••••'}</code></td>
                <td><span className={'badge ' + (a.enabled ? 'approved' : 'rejected')}>{a.enabled ? 'open' : 'closed'}</span></td>
                <td className="actions">
                  <EyeBtn onClick={() => setView(a)} />
                  <IconBtn icon="edit" label="Edit" onClick={() => setModal(a)} />
                  <IconBtn icon={a.enabled ? 'lock' : 'unlock'} label={a.enabled ? 'Close this login' : 'Open this login'} tone={a.enabled ? '' : 'good'} onClick={() => setAccessOpen(a.id, !a.enabled)} />
                  <IconBtn icon="trash" label="Delete login" tone="red" onClick={() => ask('Delete this student login?', { label: 'Delete' }).then((ok) => ok && deleteAccess(a.id))} />
                </td>
              </tr>
            ))}
          </tbody>
        </table></div>
        {!rows.length && <Empty icon="shield" text="No student logins match." />}
        <Pager pager={accPg.pager} />
      </Panel>
      {modal && <AccessForm key={modal === 'new' ? 'new' : modal.id} initial={modal === 'new' ? null : modal} onClose={() => setModal(null)} onSave={(d) => (modal === 'new' ? addAccess(d) : updateAccess(modal.id, d))} />}
      {view && (
        <DetailsDialog
          title="Student login" onClose={() => setView(null)} copy={loginText(view)}
          rows={[['Program', programName(view.program)], ['Department', view.dept], ['Username', view.username], ['Status', view.enabled ? 'Open' : 'Closed']]}
          secret={['Password', view.password]} />
      )}
    </>
  )
}

function CriteriaRow({ c, i }) {
  const ask = useConfirm()
  const { updateCriterion, deleteCriterion } = useStore()
  const [edit, setEdit] = useState(false)
  const [text, setText] = useState(c.text)
  const [group, setGroup] = useState(c.group)
  const [err, setErr] = useState('')
  if (edit) {
    return (
      <div className="crit editing">
        <input className="crit-g" placeholder="Group (optional)" value={group} onChange={(e) => setGroup(e.target.value)} />
        <input value={text} onChange={(e) => setText(e.target.value)} />
        <button className="btn primary" onClick={() => { const r = updateCriterion(c.id, { text, group }); setErr(r); if (!r) setEdit(false) }}>Save</button>
        <button className="btn" onClick={() => { setEdit(false); setText(c.text); setGroup(c.group); setErr('') }}>Cancel</button>
        {err && <span className="error">{err}</span>}
      </div>
    )
  }
  return (
    <div className="crit">
      <span className="q-no">{i + 1}</span>
      <span className="crit-text">{c.text}</span>
      <span className="crit-actions">
        <IconBtn icon="edit" label="Edit" onClick={() => setEdit(true)} />
        <IconBtn icon="trash" label="Remove" tone="red" onClick={() => ask('Remove this criterion?', { label: 'Remove' }).then((ok) => ok && deleteCriterion(c.id))} />
      </span>
    </div>
  )
}

function TemplateItem({ tpl, type, item, i }) {
  const ask = useConfirm()
  const { editTemplateItems } = useStore()
  const [edit, setEdit] = useState(false)
  const [group, setGroup] = useState(item[0])
  const [text, setText] = useState(item[1])
  const [err, setErr] = useState('')
  if (edit) {
    return (
      <div className="crit editing">
        <input className="crit-g" placeholder="Group (optional)" value={group} onChange={(e) => setGroup(e.target.value)} />
        <input value={text} onChange={(e) => setText(e.target.value)} />
        <button className="btn primary" onClick={() => { const r = editTemplateItems(tpl.id, type, 'update', { index: i, group, text }); setErr(r); if (!r) setEdit(false) }}>Save</button>
        <button className="btn" onClick={() => { setEdit(false); setGroup(item[0]); setText(item[1]); setErr('') }}>Cancel</button>
        {err && <span className="error">{err}</span>}
      </div>
    )
  }
  return (
    <div className="crit">
      <span className="q-no">{i + 1}</span>
      <span className="crit-text">{item[0] && <em className="crit-group">{item[0]} · </em>}{item[1]}</span>
      <span className="crit-actions">
        <IconBtn icon="edit" label="Edit" onClick={() => setEdit(true)} />
        <IconBtn icon="trash" label="Remove" tone="red" onClick={() => ask('Remove this statement from the template?', { label: 'Remove' }).then((ok) => ok && editTemplateItems(tpl.id, type, 'remove', { index: i }))} />
      </span>
    </div>
  )
}

function TemplatesPage() {
  const ask = useConfirm()
  const { templates, programs, addTemplate, renameTemplate, deleteTemplate, editTemplateItems } = useStore()
  const [id, setId] = useState(templates[0]?.id || '')
  const [type, setType] = useState('student')
  const [q, setQ] = useState('')
  const [text, setText] = useState('')
  const [group, setGroup] = useState('')
  const [err, setErr] = useState('')
  const [nName, setNName] = useState('')
  const [nFrom, setNFrom] = useState('')
  const [nErr, setNErr] = useState('')
  const [rename, setRename] = useState(null)
  const [showNew, setNew] = useState(false)
  const tpl = templates.find((t) => t.id === id) ?? templates[0]
  const items = tpl ? tpl[type] : []
  const typeLabel = CRITERIA_TYPES.find(([k]) => k === type)[1]
  return (
    <>
      <div className="tpl-layout">
      <aside className="tpl-list panel">
        <div className="tpl-list-head"><b>Templates</b><button className="btn primary sm" onClick={() => { setNErr(''); setNew(true) }}><Icon name="plus" size={15} /> New</button></div>
        {templates.map((t) => {
          const n = t.student.length + t.self.length + t.dept.length
          return (
            <button key={t.id} className={'tpl-item' + (tpl && t.id === tpl.id ? ' on' : '')} onClick={() => { setId(t.id); setErr(''); setRename(null) }}>
              <span className="tpl-ic"><Icon name="file" size={16} /></span>
              <span className="tpl-t"><b>{t.name}</b><small>{n} statement{n === 1 ? '' : 's'}</small></span>
            </button>
          )
        })}
        {!templates.length && <p className="muted pad">No templates yet.</p>}
      </aside>
      <div className="tpl-main">
      {showNew && (
        <div className="modal-back" onMouseDown={(e) => e.target === e.currentTarget && setNew(false)}>
          <form className="modal" onSubmit={(e) => { e.preventDefault(); const r = addTemplate({ name: nName, from: nFrom }); setNErr(r); if (!r) { setNName(''); setNFrom(''); setNew(false) } }}>
            <div className="modal-head"><h2>New template</h2><button type="button" className="x" aria-label="Close" onClick={() => setNew(false)}>×</button></div>
            <div className="modal-body">
              <Field label="Template name"><input value={nName} onChange={(e) => setNName(e.target.value)} placeholder="e.g. Diploma checklist" required /></Field>
              <Field label="Start from" required={false}>
                <select value={nFrom} onChange={(e) => setNFrom(e.target.value)}>
                  <option value="">Empty</option>
                  {programs.map((p) => <option key={p.id} value={p.id}>Copy of {p.name} criteria</option>)}
                </select>
              </Field>
              {nErr && <p className="error">{nErr}</p>}
            </div>
            <div className="modal-foot"><button type="button" className="btn" onClick={() => setNew(false)}>Cancel</button><button className="btn primary">Create template</button></div>
          </form>
        </div>
      )}
      {tpl && (
        <Panel title={tpl.name} right={
          <div className="row-actions">
            <IconBtn icon="edit" label="Rename template" tone="tb" onClick={() => setRename(rename === null ? tpl.name : null)} />
            <IconBtn icon="trash" label="Delete template" tone="tb red" onClick={() => ask(`Delete the template “${tpl.name}”? Programs keep any criteria they already loaded.`, { label: 'Delete template' }).then((ok) => ok && (deleteTemplate(tpl.id), setId('')))} />
          </div>
        }>
          {rename !== null && (
            <form className="inline-form" onSubmit={(e) => { e.preventDefault(); const r = renameTemplate(tpl.id, rename); setErr(r); if (!r) setRename(null) }}>
              <input value={rename} onChange={(e) => setRename(e.target.value)} aria-label="Template name" required />
              <button className="btn primary">Save name</button>
            </form>
          )}
          <div className="tabs">
            {CRITERIA_TYPES.map(([k, l]) => <button key={k} className={type === k ? 'on' : ''} onClick={() => { setType(k); setErr('') }}>{l}<em>{tpl[k].length}</em></button>)}
          </div>
          <div className="toolbar"><Search value={q} onChange={setQ} placeholder={`Search ${typeLabel.toLowerCase()} statements…`} /></div>
          <div className="crit-list">
            {items.map((it, i) => (hit(q, it[0], it[1]) ? <TemplateItem key={tpl.id + type + i + it[1]} tpl={tpl} type={type} item={it} i={i} /> : null))}
            {!items.length && <Empty icon="list" text="No statements yet. Add the first one below." />}
          </div>
          <form className="crit-add" onSubmit={(e) => { e.preventDefault(); const r = editTemplateItems(tpl.id, type, 'add', { group, text }); setErr(r); if (!r) setText('') }}>
            <input className="crit-g" placeholder="Group (optional)" value={group} onChange={(e) => setGroup(e.target.value)} />
            <input placeholder={`Add a ${typeLabel.toLowerCase()} statement…`} value={text} onChange={(e) => setText(e.target.value)} />
            <button className="btn primary">Add</button>
          </form>
          {err && <p className="error">{err}</p>}
        </Panel>
      )}
      {!tpl && <Panel><Empty icon="list" text="No templates yet. Click “New” to create one." /></Panel>}
      </div>
      </div>
    </>
  )
}

function CriteriaPage() {
  const ask = useConfirm()
  const { programs, criteria, criteriaOf, addCriterion, clearCriteria, applyTemplate, copyCriteria, templates } = useStore()
  const [pid, setPid] = useState(programs[0]?.id || '')
  const [type, setType] = useState('student')
  const [q, setQ] = useState('')
  const [text, setText] = useState('')
  const [group, setGroup] = useState('')
  const [msg, setMsg] = useState('')
  const [tpl, setTpl] = useState('')
  const [scope, setScope] = useState('this')
  const prog = programs.find((p) => p.id === pid) ?? programs[0]
  if (!prog) return <Panel><Empty icon="list" text="The programs could not be loaded. Check that the backend is running and seeded." /></Panel>
  const list = criteriaOf(prog.id, type)
  const visible = list.filter((c) => hit(q, c.text, c.group))
  const groups = [...new Set(list.map((c) => c.group).filter(Boolean))]
  const typeLabel = CRITERIA_TYPES.find(([k]) => k === type)[1]
  const count = (pr, t) => criteria.filter((c) => c.program === pr && c.type === t).length
  const scopeType = scope === 'this' ? type : ''

  return (
    <>
      <div className="toolbar">
        <label className="tool-l" htmlFor="crit-program">Program</label>
        <select id="crit-program" value={prog.id} onChange={(e) => { setPid(e.target.value); setMsg('') }}>
          {programs.map((p) => <option key={p.id} value={p.id}>{p.name} ({['student', 'self', 'dept'].reduce((n, t) => n + count(p.id, t), 0)} criteria)</option>)}
        </select>
      </div>
      <Panel title={`${prog.name} · assessment criteria`} sub="Every statement is rated 1–5. Changes apply to new evaluations; past results keep their recorded ratings.">
        <div className="tabs">
          {CRITERIA_TYPES.map(([k, l]) => <button key={k} className={type === k ? 'on' : ''} onClick={() => { setType(k); setMsg('') }}>{l}<em>{count(prog.id, k)}</em></button>)}
        </div>
        <div className="crit-tools">
          <div>
            <label className="tool-l">Fill {prog.name} from</label>
            <div className="inline-form">
              <select value={tpl} onChange={(e) => setTpl(e.target.value)} aria-label="Source of criteria">
                <option value="">Choose a source…</option>
                <optgroup label="Templates (see the Templates page)">{templates.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</optgroup>
                <optgroup label="Copy another program’s criteria">{programs.filter((p) => p.id !== prog.id).map((p) => <option key={p.id} value={'copy:' + p.id}>{p.name}</option>)}</optgroup>
              </select>
              <button className="btn" disabled={!tpl} onClick={() => setMsg(tpl.startsWith('copy:') ? copyCriteria(tpl.slice(5), prog.id, scopeType) : applyTemplate(tpl, prog.id, scopeType))}><Icon name="upload" size={16} /> Load into {prog.name}</button>
            </div>
          </div>
          <div>
            <label className="tool-l">Apply to</label>
            <select value={scope} onChange={(e) => setScope(e.target.value)}><option value="this">{typeLabel} only</option><option value="all">All three checklists</option></select>
          </div>
        </div>
        {msg && <p className="error">{msg}</p>}
        <div className="toolbar">
          <Search value={q} onChange={setQ} placeholder={`Search ${typeLabel.toLowerCase()} criteria…`} />
          <span className="spacer" />
          <span className="muted">{visible.length} of {list.length} shown</span>
          {list.length > 0 && <IconBtn icon="trash" label="Clear list" tone="tb red" onClick={() => ask(`Remove all ${list.length} ${typeLabel.toLowerCase()} criteria from ${prog.name}?`, { label: 'Clear list' }).then((ok) => ok && clearCriteria(prog.id, type))} />}
        </div>
        {!list.length && <Empty icon="list" text="No criteria yet. Load a template, copy from another program, or add your own below." />}
        {groupItems(visible).map(({ g, items }) => (
          <div key={g || 'x'}>
            {g && <h4 className="qgroup-title">{g}</h4>}
            {items.map((c) => <CriteriaRow key={c.id + c.text} c={c} i={list.indexOf(c)} />)}
          </div>
        ))}
        {list.length > 0 && !visible.length && <Empty icon="list" text="No criteria match your search." />}
        <h4 className="sub-h">Add a criterion</h4>
        <form className="crit-add" onSubmit={(e) => { e.preventDefault(); const r = addCriterion({ program: prog.id, type, group, text }); setMsg(r); if (!r) setText('') }}>
          {type === 'self' && (
            <>
              <input list="crit-groups" placeholder="Group, e.g. Assessment (optional)" value={group} onChange={(e) => setGroup(e.target.value)} />
              <datalist id="crit-groups">{groups.map((g) => <option key={g} value={g} />)}</datalist>
            </>
          )}
          <input placeholder={`New ${typeLabel.toLowerCase()} statement…`} value={text} onChange={(e) => setText(e.target.value)} required />
          <button className="btn primary">Add</button>
        </form>
      </Panel>
    </>
  )
}

function DetailsDialog({ title, rows, secret, copy, onClose, head }) {
  const [show, setShow] = useState(false)
  return (
    <div className="modal-back" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal" role="dialog" aria-label={title}>
        <div className="modal-head"><h2>{title}</h2><button type="button" className="x" aria-label="Close" onClick={onClose}>×</button></div>
        <div className="modal-body">
          {head && (
            <div className="dd-head">
              <Avatar name={head.name} size={52} />
              <div><h3>{head.name}</h3>{head.sub && <p>{head.sub}</p>}</div>
              {head.badge}
            </div>
          )}
          <dl className="details tiles">
            {rows.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v || '—'}</dd></div>)}
            {secret && (
              <div>
                <dt>{secret[0]}</dt>
                <dd><code>{show ? secret[1] : '••••••••'}</code>
                  <button type="button" className="icon-btn" title={show ? 'Hide' : 'Show'} aria-label={show ? 'Hide password' : 'Show password'} onClick={() => setShow(!show)}><Icon name={show ? 'eyeOff' : 'eye'} size={16} /></button>
                </dd>
              </div>
            )}
          </dl>
        </div>
        <div className="modal-foot"><CopyButton label="Copy credentials" text={copy} className="btn primary" /><button className="btn" onClick={onClose}>Close</button></div>
      </div>
    </div>
  )
}

const EyeBtn = ({ onClick }) => (
  <IconBtn icon="eye" label="View details" onClick={onClick} />
)

function CredentialsDialog({ info, onClose }) {
  const text = `Sign in: ${window.location.origin}/login
Email: ${info.email}
Password: ${info.password}`
  return (
    <div className="modal-back" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal">
        <div className="modal-head"><h2>{info.isNew ? 'User registered' : 'Password updated'}</h2><button type="button" className="x" aria-label="Close" onClick={onClose}>×</button></div>
        <div className="modal-body">
          <p className="muted">Copy these credentials and share them with <b>{info.name}</b> ({ROLE_LABEL[info.role]}). You can view them again later with the eye icon.</p>
          <pre className="cred-box">{text}</pre>
        </div>
        <div className="modal-foot"><CopyButton label="Copy credentials" text={text} className="btn primary" /><button className="btn" onClick={onClose}>Done</button></div>
      </div>
    </div>
  )
}

function UserManagement() {
  const ask = useConfirm()
  const { users, user: me, addUser, updateUser, setActive, deleteUser, deptNames, programName } = useStore()
  const [q, setQ] = useState('')
  const [role, setRole] = useState('')
  const [dp, setDp] = useState('')
  const [st, setSt] = useState('')
  const [modal, setModal] = useState(null) // null | 'new' | user
  const [msg, setMsg] = useState('')
  const [created, setCreated] = useState(null)
  const [view, setView] = useState(null)
  const list = users.filter((u) =>
    (!role || u.role === role) && (!dp || u.dept === dp) &&
    (!st || (st === 'active') === u.active) &&
    hit(q, u.name, u.email, u.phone || '', u.dept || '', ROLE_LABEL[u.role]))
  const userPg = usePaged(list, 10)
  const count = (r) => users.filter((u) => u.role === r).length
  const act = (res) => setMsg(res || '')

  return (
    <>
      <div className="kpis">
        <Kpi icon="users" label="Total users" value={users.length} />
        <Kpi icon="user" label="Instructors" value={count('trainer')} accent="violet" />
        <Kpi icon="shield" label="Department heads" value={count('head')} accent="green" />
        <Kpi icon="clock" label="Deactivated" value={users.filter((u) => !u.active).length} accent="amber" />
      </div>
      <Panel title="Users" sub={`${list.length} of ${users.length} shown`} flush right={
        <button className="btn primary" onClick={() => { setMsg(''); setModal('new') }}>+ Register user</button>
      }>
        <div className="toolbar pad">
          <Search value={q} onChange={setQ} placeholder="Search name, phone, email, department…" />
          <Pick value={role} onChange={setRole} label="Role" options={STAFF_ROLES} />
          <Pick value={dp} onChange={setDp} label="Department" options={deptNames} />
          <Pick value={st} onChange={setSt} label="Status" options={[['active', 'Active'], ['inactive', 'Inactive']]} />
          <ClearBtn active={q || role || dp || st} onClick={() => { setQ(''); setRole(''); setDp(''); setSt('') }} />
        </div>
        {msg && <p className="error pad">{msg}</p>}
        <div className="table-wrap"><table className="table">
          <thead><tr><th>User</th><th>Role</th><th>Department</th><th>Programs</th><th>Status</th><th>Actions</th></tr></thead>
          <tbody>
            {userPg.rows.map((u) => (
              <tr key={u.id} className={u.active ? '' : 'dim'}>
                <td><div className="person"><Avatar name={u.name} size={30} /><b>{u.name}</b></div></td>
                <td><span className={'role-tag ' + u.role}>{ROLE_LABEL[u.role]}</span></td>
                <td>{u.dept || <span className="muted">All</span>}</td>
                <td>{u.role === 'trainer' ? (u.programs || []).map((id) => programName(id)).join(', ') || '—' : <span className="muted">All</span>}</td>
                <td>
                  <label className={'switch' + (u.id === me.id ? ' locked' : '')} title={u.id === me.id ? 'You cannot deactivate your own account' : u.active ? 'Click to deactivate' : 'Click to activate'}>
                    <input type="checkbox" role="switch" checked={u.active} disabled={u.id === me.id} aria-label={`${u.name} active`} onChange={() => act(setActive(u.id, !u.active))} />
                    <span className="track" /><span className="sw-l">{u.active ? 'Active' : 'Inactive'}</span>
                  </label>
                </td>
                <td className="actions">
                  <EyeBtn onClick={() => setView(u)} />
                  <IconBtn icon="edit" label="Edit" onClick={() => { setMsg(''); setModal(u) }} />
                  {u.id !== me.id && <IconBtn icon="trash" label="Delete user" tone="red" onClick={() => ask(u.role === 'trainer' ? `Delete ${u.name}? All of this instructor's evaluations (student, department and self) are deleted too. This cannot be undone.` : `Delete ${u.name}? This cannot be undone.`, { label: 'Delete' }).then((ok) => ok && act(deleteUser(u.id)))} />}
                </td>
              </tr>
            ))}
          </tbody>
        </table></div>
        {!list.length && <Empty icon="users" text="No users match your search." />}
        <Pager pager={userPg.pager} />
      </Panel>
      {modal && (
        <UserForm
          key={modal === 'new' ? 'new' : modal.id}
          initial={modal === 'new' ? null : modal}
          onClose={() => setModal(null)}
          onSave={(data) => {
            const r = modal === 'new' ? addUser(data) : updateUser(modal.id, data)
            if (!r && data.password) setCreated({ name: data.name, email: data.email.trim().toLowerCase(), password: data.password, role: data.role ?? modal.role, isNew: modal === 'new' })
            return r
          }}
        />
      )}
      {created && <CredentialsDialog info={created} onClose={() => setCreated(null)} />}
      {view && (
        <DetailsDialog
          title="User details" onClose={() => setView(null)}
          head={{ name: view.name, sub: view.email, badge: <span className={'role-tag ' + view.role}>{ROLE_LABEL[view.role]}</span> }}
          copy={`Sign in: ${window.location.origin}/login
Email: ${view.email}
Password: ${view.password}`}
          rows={[
            ['Phone', view.phone], ['Department', view.dept || 'All departments'],
            ...(view.role === 'trainer' ? [['Programs', (view.programs || []).map((id) => programName(id)).join(', ')], ['Employment', empLabel(view.employment)], ['Sex', view.sex]] : [['Programs', 'All programs']]),
            ['Registered', view.createdAt], ['Status', view.active ? 'Active' : 'Inactive'],
          ]}
          secret={['Password', view.password]} />
      )}
    </>
  )
}

function EvalEditDialog({ kind, rec, onClose }) {
  const { criteriaOf, updateEvaluation, trainerName, programName } = useStore()
  const criteria = criteriaOf(rec.program, kind)
  const [ratings, setRatings] = useState(Object.fromEntries(criteria.map((c) => [c.id, rec.ratings[c.id] || 0]).filter(([, v]) => v)))
  const [comment, setComment] = useState(rec.comment || '')
  const [year, setYear] = useState(rec.year)
  const [semester, setSemester] = useState(rec.semester)
  const missing = criteria.filter((c) => !ratings[c.id]).length
  return (
    <div className="modal-back" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <form className="modal wide" onSubmit={(e) => { e.preventDefault(); if (missing) return; updateEvaluation(kind, rec.id, { ratings: { ...rec.ratings, ...ratings }, comment, year, semester }); onClose() }}>
        <div className="modal-head"><h2>Edit evaluation · {trainerName(rec.trainerId)}</h2><button type="button" className="x" aria-label="Close" onClick={onClose}>×</button></div>
        <div className="modal-body">
          <p className="hint">{programName(rec.program)} · {kind === 'student' ? 'Student evaluation (anonymous)' : kind === 'dept' ? 'Department evaluation' : 'Self evaluation'} · given {rec.date}</p>
          <div className="grid2">
            <Field label="Academic year"><Select value={year} onChange={setYear} options={YEARS} /></Field>
            <Field label="Semester"><Select value={semester} onChange={setSemester} options={SEMESTERS} /></Field>
          </div>
          <CriteriaQuestions criteria={criteria} values={ratings} onChange={setRatings} />
          <Field label="Comment" required={false}><textarea rows={3} value={comment} onChange={(e) => setComment(e.target.value)} /></Field>
          {missing > 0 && <p className="error">Rate every statement ({missing} left).</p>}
        </div>
        <div className="modal-foot"><button type="button" className="btn" onClick={onClose}>Cancel</button><button className="btn primary" disabled={missing > 0}>Save changes</button></div>
      </form>
    </div>
  )
}

/* ---------- shell ---------- */

// A styled replacement for the browser's confirm(): ask(message, { label }) resolves true or false.
const ConfirmCtx = createContext(() => Promise.resolve(false))
const useConfirm = () => useContext(ConfirmCtx)

function ConfirmProvider({ children }) {
  const [req, setReq] = useState(null)
  const ask = (message, { title = 'Please confirm', label = 'Confirm' } = {}) => new Promise((resolve) => setReq({ message, title, label, resolve }))
  const close = (v) => { req.resolve(v); setReq(null) }
  useEffect(() => {
    if (!req) return
    const onKey = (e) => { if (e.key === 'Escape') { req.resolve(false); setReq(null) } }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [req])
  return (
    <ConfirmCtx.Provider value={ask}>
      {children}
      {req && (
        <div className="modal-back confirm-back" onMouseDown={(e) => e.target === e.currentTarget && close(false)}>
          <div className="modal confirm" role="alertdialog" aria-modal="true" aria-label={req.title}>
            <div className="confirm-icon"><Icon name="alert" size={26} /></div>
            <h2>{req.title}</h2>
            <p>{req.message}</p>
            <div className="confirm-actions">
              <button type="button" className="btn" autoFocus onClick={() => close(false)}>Cancel</button>
              <button type="button" className="btn danger solid" onClick={() => close(true)}>{req.label}</button>
            </div>
          </div>
        </div>
      )}
    </ConfirmCtx.Provider>
  )
}

function ProfileMenu() {
  const { user, logout, updateProfile, changePassword } = useStore()
  const [open, setOpen] = useState(false)
  const [dlg, setDlg] = useState(null) // 'profile' | 'password'
  const staff = user.role !== 'student'
  const [f, setF] = useState({ name: user.name, email: user.email, phone: user.phone || '' })
  const [pw, setPw] = useState({ cur: '', next: '', again: '' })
  const [msg, setMsg] = useState({ err: '', ok: '' })
  const show = (k) => { setMsg({ err: '', ok: '' }); setF({ name: user.name, email: user.email, phone: user.phone || '' }); setPw({ cur: '', next: '', again: '' }); setDlg(k); setOpen(false) }
  const saveProfile = (e) => {
    e.preventDefault()
    const err = updateProfile(f)
    setMsg(err ? { err, ok: '' } : { err: '', ok: 'Profile updated.' })
  }
  const savePw = (e) => {
    e.preventDefault()
    if (pw.next !== pw.again) return setMsg({ err: 'The new passwords do not match.', ok: '' })
    changePassword(pw.cur, pw.next).then((err) => {
      if (err) return setMsg({ err, ok: '' })
      setPw({ cur: '', next: '', again: '' }); setMsg({ err: '', ok: 'Password changed.' })
    })
  }
  return (
    <div className="profile-menu">
      <button className="avatar-btn" aria-label="Account menu" aria-expanded={open} onClick={() => setOpen(!open)}><Avatar name={user.name} size={38} /></button>
      {open && (
        <div className="menu-pop" role="menu" onMouseLeave={() => setOpen(false)}>
          <div className="menu-who">
            <b>{user.name}</b>
            <small>{user.programName ? user.programName + ' ' : ''}{ROLE_LABEL[user.role]}{user.dept ? ` · ${user.dept}` : ''}</small>
            {user.email && <small>{user.email}</small>}
          </div>
          {staff && <button role="menuitem" onClick={() => show('profile')}><Icon name="user" size={16} /> My profile</button>}
          {staff && <button role="menuitem" onClick={() => show('password')}><Icon name="shield" size={16} /> Change password</button>}
          <button role="menuitem" onClick={logout}><Icon name="logout" size={16} /> Sign out</button>
        </div>
      )}
      {dlg && (
        <div className="modal-back" onMouseDown={(e) => e.target === e.currentTarget && setDlg(null)}>
          <form className="modal" onSubmit={dlg === 'profile' ? saveProfile : savePw}>
            <div className="modal-head"><h2>{dlg === 'profile' ? 'My profile' : 'Change password'}</h2><button type="button" className="x" aria-label="Close" onClick={() => setDlg(null)}>×</button></div>
            <div className="modal-body">
              {msg.err && <div className="notice err">{msg.err}</div>}
              {msg.ok && <div className="notice ok"><Icon name="check" size={18} /> {msg.ok}</div>}
              {dlg === 'profile' ? (
                <>
                  <p className="hint">{ROLE_LABEL[user.role]}{user.dept ? ` · ${user.dept}` : ''}</p>
                  <Field label="Full name"><input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} required /></Field>
                  <Field label="Email address"><input type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} required /></Field>
                  <Field label="Phone number"><input type="tel" pattern="[+0-9 ]{7,}" title="Digits only, e.g. 0911223344" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} required /></Field>
                </>
              ) : (
                <>
                  <Field label="Current password"><input type="password" autoComplete="current-password" value={pw.cur} onChange={(e) => setPw({ ...pw, cur: e.target.value })} required /></Field>
                  <Field label="New password"><input type="password" minLength={4} autoComplete="new-password" value={pw.next} onChange={(e) => setPw({ ...pw, next: e.target.value })} required /></Field>
                  <Field label="Repeat new password"><input type="password" minLength={4} autoComplete="new-password" value={pw.again} onChange={(e) => setPw({ ...pw, again: e.target.value })} required /></Field>
                </>
              )}
            </div>
            <div className="modal-foot"><button type="button" className="btn ghost" onClick={() => setDlg(null)}>Close</button><button className="btn">{dlg === 'profile' ? 'Save changes' : 'Change password'}</button></div>
          </form>
        </div>
      )}
    </div>
  )
}

const NAV = {
  admin: [['dash', 'Dashboard', 'dashboard', 'Institution-wide instructor performance'], ['trainers', 'Instructors', 'users', 'Every instructor ranked by overall result, with full evaluations'], ['depts', 'Departments', 'building', 'Register departments, fields of profession and units of competency'], ['sections', 'Sections', 'list', 'Add, rename and delete the class sections students choose from'], ['programs', 'Programs & logins', 'shield', 'TVET, Degree, Masters and the student login for each department'], ['templates', 'Templates', 'list', 'Reusable checklists to load into any program'], ['criteria', 'Assessment criteria', 'check', 'Pick a program and prepare its checklists'], ['users', 'User management', 'users', 'Register and manage instructors, department heads and administrators'], ['letters', 'Result letters', 'list', 'Letters that notify each instructor of their result — download as PDF']],
  head: [['approve', 'Approvals', 'check', 'Review student evaluations and instructor self-evaluations'], ['deptEval', 'Evaluate instructors', 'edit', 'Give your department’s evaluation of each instructor'], ['dash', 'Department dashboard', 'dashboard', 'Performance of your department’s instructors'], ['trainers', 'Instructors', 'users', 'Your instructors ranked by overall result, with full evaluations'], ['letters', 'Result letters', 'list', 'Letters that notify each instructor of their result — download as PDF']],
  student: [['eval', 'Evaluate an instructor', 'edit', 'Share anonymous feedback on your instructor']],
  trainer: [['self', 'Self evaluation', 'edit', 'Assess your own training delivery'], ['mine', 'My submissions', 'list', 'Track approval status'], ['letters', 'My result letter', 'list', 'View and download the letter with your evaluation result'], ['results', 'My results', 'chart', 'What trainees say about your training']],
}

function Shell({ page, go }) {
  const { user, logout } = useStore()
  const nav = NAV[user.role]
  const cur = nav.find((n) => n[0] === page)
  const views = {
    dash: <Dashboard dept={user.role === 'head' ? user.dept : ''} />,
    depts: <Departments />, programs: <ProgramsPage />, sections: <SectionsPage />, criteria: <CriteriaPage />, users: <UserManagement />, deptEval: <DeptEvalPage />, eval: <StudentForm />, approve: <ApprovalsPage />, self: <SelfEvalForm />,
    mine: <MySelfEvals />, results: <MyResults />, trainers: <TrainersPage />, templates: <TemplatesPage />, letters: <LettersPage own={user.role === 'trainer'} />,
  }
  return (
    <div className="shell">
      <aside>
        <div className="logo"><img src="/admas-logo.png" alt="" className="logo-img" /> <span>Admas University<small>Instructor evaluation</small></span></div>
        <nav>
          {nav.map(([k, l, ic]) => <button key={k} className={page === k ? 'on' : ''} onClick={() => go(k)}><Icon name={ic} /> {l}</button>)}
        </nav>
        <button className="signout" onClick={logout}><Icon name="logout" /> Sign out</button>
      </aside>
      <div className="main">
        <header>
          <div><h1>{cur[1]}</h1><p>{cur[3]}</p></div>
          <div className="head-right">
            <ProfileMenu />
          </div>
        </header>
        <main key={page}>{user.role === 'head' && !user.dept ? <Panel><Empty icon="building" text="Your account is not assigned to a department yet. Ask the administrator to assign you under Departments." /></Panel> : views[page]}</main>
        <PoweredBy className="powered-app" />
      </div>
    </div>
  )
}

// Each portal page has its own URL, e.g. /login, /dashboard, /users.
const PATHS = {
  dash: '/dashboard', depts: '/departments', programs: '/programs', sections: '/sections', criteria: '/criteria', templates: '/templates', users: '/users',
  approve: '/approvals', letters: '/result-letters', trainers: '/trainers', deptEval: '/evaluate-trainers', self: '/self-evaluation', mine: '/my-submissions',
  results: '/my-results', eval: '/evaluate-trainer',
}
const cleanPath = () => location.pathname.replace(/\/+$/, '') || '/'

function useRoute() {
  const [path, setPath] = useState(cleanPath)
  useEffect(() => {
    const onPop = () => setPath(cleanPath())
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [])
  const go = (to, replace = false) => {
    if (to === cleanPath()) return
    history[replace ? 'replaceState' : 'pushState'](null, '', to)
    setPath(to)
  }
  return [path, go]
}

function Gate() {
  const { user } = useStore()
  const [path, go] = useRoute()
  const nav = user ? NAV[user.role] : null
  const page = nav?.find(([k]) => PATHS[k] === path)
  // Signed out: / is the public home page and /login the sign-in form. Signed in -> a page this role may open, else its first page.
  const target = !user ? (path === '/' || path === '/login' ? null : '/') : page ? null : PATHS[nav[0][0]]
  useEffect(() => { if (target && target !== path) go(target, true) })
  if (!user) return path === '/login' ? <Login onBack={() => go('/')} /> : <Home onLogin={() => go('/login')} />
  if (!page) return null
  return <Shell key={user.id} page={page[0]} go={(k) => go(PATHS[k])} />
}

export default function App() {
  return <StoreProvider><ConfirmProvider><Gate /></ConfirmProvider></StoreProvider>
}
