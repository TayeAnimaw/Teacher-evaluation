import { useState } from 'react'
import { createPortal } from 'react-dom'
import { useStore } from './store'
import { usePaged, Pager } from './Pager'
import { SEMESTERS, YEARS, avg, gradeLabel } from './data'

const mean = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0)

// Student, department and self scores for one trainer (approved records only), optionally limited to a period.
// The overall score re-weights over the sources that exist: students 50, department 30, self 20.
function letterScores(id, { studentEvals, deptEvals, selfEvals }, year, semester) {
  const ok = (e) => e.trainerId === id && (!year || e.year === year) && (!semester || e.semester === semester)
  const st = studentEvals.filter((e) => ok(e) && (!e.status || e.status === 'approved'))
  const de = deptEvals.filter(ok)
  const se = (selfEvals || []).filter((e) => ok(e) && e.status === 'approved')
  const s = mean(st.map((e) => avg(e.ratings)))
  const d = mean(de.map((e) => avg(e.ratings)))
  const f = mean(se.map((e) => avg(e.ratings)))
  const parts = [[s, 50], [d, 30], [f, 20]].filter(([v]) => v)
  const w = parts.reduce((x, [, k]) => x + k, 0)
  // ready: students, the department and an approved self-evaluation are all in (instructors see their letter only then).
  const has = { student: st.length > 0, dept: de.length > 0, self: se.length > 0 }
  return { student: s, dept: d, self: f, total: w ? parts.reduce((x, [v, k]) => x + v * k, 0) / w : 0, has, ready: has.student && has.dept && has.self }
}

// Round ink stamp of the campus dean's office with rough-ink texture (sample seal, not an official one).
function Stamp() {
  return (
    <svg className="stamp" viewBox="0 0 200 200" width="170" height="170" role="img" aria-label="Stamp: Admas University, Meskel Campus, Campus Dean's Office">
      <defs>
        <path id="stamp-top" d="M100 100 m-72 0 a72 72 0 0 1 144 0" />
        <path id="stamp-bot" d="M100 100 m-82 0 a82 82 0 0 0 164 0" />
        <filter id="stamp-ink" x="-5%" y="-5%" width="110%" height="110%">
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="7" result="n" />
          <feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -2.2 1.55" result="m" />
          <feComposite in="SourceGraphic" in2="m" operator="in" result="t" />
          <feDisplacementMap in="t" in2="n" scale="1.6" />
        </filter>
      </defs>
      <g filter="url(#stamp-ink)" fill="none" stroke="#1e3a8a" opacity="1">
        <circle cx="100" cy="100" r="95" strokeWidth="4.5" />
        <circle cx="100" cy="100" r="89" strokeWidth="1.2" />
        <circle cx="100" cy="100" r="56" strokeWidth="2.2" />
        <circle cx="100" cy="100" r="51" strokeWidth=".9" />
        <g fill="#1e3a8a" stroke="none" fontFamily="Georgia, 'Times New Roman', serif" fontWeight="700">
          <text fontSize="17" letterSpacing="2.6" textAnchor="middle"><textPath href="#stamp-top" startOffset="50%">ADMAS UNIVERSITY</textPath></text>
          <text fontSize="14" letterSpacing="2.2" textAnchor="middle"><textPath href="#stamp-bot" startOffset="50%" side="left">MESKEL CAMPUS · ADDIS ABABA</textPath></text>
          <text x="100" y="86" textAnchor="middle" fontSize="12.5" letterSpacing="1">CAMPUS DEAN</text>
          <text x="100" y="104" textAnchor="middle" fontSize="12.5" letterSpacing="1">OFFICE</text>
          <path d="M100 112l3.3 6.7 7.4 1.1-5.3 5.2 1.2 7.4-6.6-3.5-6.6 3.5 1.2-7.4-5.3-5.2 7.4-1.1z" />
          <circle cx="23" cy="100" r="3.2" /><circle cx="177" cy="100" r="3.2" />
        </g>
      </g>
    </svg>
  )
}

// Digital signature: a handwritten-style scribble (not the typed name) with a "digitally signed" note.
// A "T. Sewunet"-style signature: big looping T, then a flowing tail and an underline swoosh.
const SIGNATURE = [
  'M6 14c10-6 26-9 44-8',
  'M28 7c-3 14-4 26-14 34-4 3-6-1-2-5 8-8 18-4 26-10 6-5 10-9 16-9 5 0 2 8 8 8s10-12 15-12 1 10 7 10 12-6 20-8',
  'M20 46c24-5 60-6 100-12',
]
function DigitalSig() {
  return (
    <div className="dsig">
      <svg viewBox="0 0 150 52" width="150" height="52" aria-hidden="true">
        {SIGNATURE.map((d, i) => <path key={i} d={d} fill="none" stroke="#1e3a8a" strokeWidth={i === 2 ? 1.4 : 2.2} strokeLinecap="round" strokeLinejoin="round" />)}
      </svg>
    </div>
  )
}

const CC = ['Abubekir Abdu', 'Chalachew Argaw', 'Taye Animaw', 'Central Human Resource', 'Campus Dean Office']

const f2 = (v) => (v ? v.toFixed(2) : '—')

// The evaluation result notification sent to a trainer (Admas University letter layout).
function LetterSheet({ trainer, scores, year, semester, head, dept, date }) {
  // Sample reference number: ADU/MC/<department>/<trainer no.>/<year>
  const words = (dept || trainer.dept || '').split(/\s+/).filter(Boolean)
  const code = (words.length === 1 ? words[0].slice(0, 4) : words.map((w) => w[0]).join('')).toUpperCase() || 'GEN'
  const refNo = `ADU/MC/${code}/${String(trainer.id).replace(/\D/g, '').padStart(3, '0')}/${date.slice(-4)}`
  return (
    <section className="letter-sheet">
      <div className="letter-head">
        <img src="/admas-logo.png" alt="" width="84" height="84" />
        <div>
          <b>Admas University</b>
          <span>Meskel Campus · {dept || 'Department'}</span>
        </div>
        <div className="letter-meta"><span>Ref. No.: {refNo}</span><span>Date: {date}</span></div>
      </div>
      <p><b>To: {trainer.name}</b><br />{trainer.dept} department</p>
      <p><b>Subject: <u>Notification of evaluation result</u></b></p>
      <p>
        {year || 'All years'}{semester ? `, semester ${semester}` : ''} — your performance was evaluated by your students, by your department head and by yourself (self-evaluation). The result is shown below.
        The overall score is the weighted average of the available scores (students 50%, department 30%, self 20%) on a scale of 1–5. Only approved evaluations are counted.
      </p>
      <table>
        <thead><tr><th>No.</th><th>Evaluated by</th><th>Score (out of 5)</th><th>Remark</th></tr></thead>
        <tbody>
          <tr><td>1</td><td>Students</td><td>{f2(scores.student)}</td><td>{gradeLabel(scores.student)}</td></tr>
          <tr><td>2</td><td>Department head</td><td>{f2(scores.dept)}</td><td>{gradeLabel(scores.dept)}</td></tr>
          <tr><td>3</td><td>Self-evaluation (yours)</td><td>{f2(scores.self)}</td><td>{scores.self ? gradeLabel(scores.self) : '—'}</td></tr>
          <tr className="sum"><td /><td>Overall result</td><td>{f2(scores.total)}</td><td>{gradeLabel(scores.total)}</td></tr>
        </tbody>
      </table>
      <p>Thank you for your work. Please continue to improve on the areas where your score is lower.</p>
      <div className="letter-sign">
        <div className="sig-box">
          <b>{head.name}</b>
          <b>Tadese Sewunet</b>
          <DigitalSig />
          <span>Admas University · Meskel Campus</span>
        </div>
        <Stamp />
      </div>
      <p className="letter-cc"><b>CC:</b> {CC.join(' · ')}</p>
    </section>
  )
}

// The browser names the saved PDF after the page title, so use the trainer's name while printing.
function printAs(title) {
  const old = document.title
  document.title = title
  const restore = () => { document.title = old; window.removeEventListener('afterprint', restore) }
  window.addEventListener('afterprint', restore)
  window.print()
}

export default function LettersPage({ own = false }) {
  const store = useStore()
  const { user, trainers } = store
  const dept = user.dept
  const [year, setYear] = useState('')
  const [semester, setSemester] = useState('')
  const [q, setQ] = useState('')
  const [dsel, setDsel] = useState('')
  const [pick, setPick] = useState(null) // trainer id or 'all' being shown
  const [date] = useState(() => new Date().toLocaleDateString("en-GB"))
  const list = trainers.filter((t) => t.active && (own ? t.id === user.id : (!dept || t.dept === dept)) && (!dsel || t.dept === dsel) &&
    `${t.name} ${t.phone || ''} ${t.dept}`.toLowerCase().includes(q.trim().toLowerCase()))
  const all = list.map((t) => ({ t, s: letterScores(t.id, store, year, semester) }))
  // An instructor sees their own letter only once all three evaluations are filled in or approved.
  const rows = own ? all.filter((r) => r.s.ready) : all
  const waiting = own && all[0] && !all[0].s.ready ? all[0].s.has : null
  const [preview, setPreview] = useState(false)
  const lp = usePaged(rows, 10)
  const shown = pick === 'all' ? rows : rows.filter((r) => r.t.id === pick)
  const sheets = shown.map(({ t, s }) => <LetterSheet key={t.id} trainer={t} scores={s} year={year} semester={semester} head={store.users.find((u) => u.role === 'head' && u.active && u.dept === t.dept) || { name: 'Department Head' }} date={date} dept={dept || t.dept} />)
  return (
    <>
      <div className="panel">
        <div className="toolbar pad no-print">
          {!own && <input type="search" className="plain-search" placeholder="Search instructor…" aria-label="Search instructor" value={q} onChange={(e) => setQ(e.target.value)} />}
          {!own && !dept && <label className={"pick" + (dsel ? " set" : "")}><span>Department</span><select value={dsel} onChange={(e) => setDsel(e.target.value)} aria-label="Department"><option value="">All</option>{store.deptNames.map((d) => <option key={d}>{d}</option>)}</select></label>}
          <label className={"pick" + (year ? " set" : "")}><span>Year</span><select value={year} onChange={(e) => setYear(e.target.value)} aria-label="Year"><option value="">All</option>{YEARS.map((y) => <option key={y}>{y}</option>)}</select></label>
          <label className={"pick" + (semester ? " set" : "")}><span>Semester</span><select value={semester} onChange={(e) => setSemester(e.target.value)} aria-label="Semester"><option value="">All</option>{SEMESTERS.map((s) => <option key={s}>{s}</option>)}</select></label>
          <span className="spacer" /><button type="button" className="ib tb good" data-tip={own ? 'Download my letter (PDF)' : 'Download all letters (PDF)'} aria-label={own ? 'Download my letter (PDF)' : 'Download all letters (PDF)'} disabled={!rows.length} onClick={() => { setPick('all'); setPreview(false); setTimeout(() => printAs(own && rows[0] ? `${rows[0].t.name} - Result letter` : 'Result letters'), 50) }}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 3v12m0 0l-4-4m4 4l4-4M4 21h16" /></svg></button>
        </div>
        <div className="table-wrap"><table className="table">
          <thead><tr><th>Instructor</th><th>Department</th><th>Student</th><th>Department</th><th>Self</th><th>Letter score</th><th>{own ? 'Result letter' : 'Letter'}</th></tr></thead>
          <tbody>
            {lp.rows.map(({ t, s }) => (
              <tr key={t.id}>
                <td>{t.name}</td><td>{t.dept}</td><td>{f2(s.student)}</td><td>{f2(s.dept)}</td><td>{f2(s.self)}</td><td><b>{f2(s.total)}</b></td>
                <td className="actions">
                  <button type="button" className="ib" data-tip="Preview letter" aria-label="Preview letter" onClick={() => { setPick(t.id); setPreview(true) }}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 15a3 3 0 100-6 3 3 0 000 6z" /></svg></button>
                  <button type="button" className="ib good" data-tip="Download PDF" aria-label="Download PDF" disabled={!s.total} onClick={() => { setPick(t.id); setPreview(false); setTimeout(() => printAs(`${t.name} - Result letter`), 50) }}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 3v12m0 0l-4-4m4 4l4-4M4 21h16" /></svg></button>
                </td>
              </tr>
            ))}
            {!rows.length && <tr><td colSpan="7">{own ? 'Your result letter is not ready yet.' : 'No instructors match.'}</td></tr>}
          </tbody>
        </table></div>
        {waiting && (
          <div className="letter-wait">
            <p>Your result letter{year || semester ? ' for this period' : ''} appears here once all three evaluations are complete:</p>
            <ul>
              {[['student', 'Student evaluations'], ['dept', 'Department evaluation'], ['self', 'Your self-evaluation, approved by the department head']].map(([k, label]) => (
                <li key={k} className={waiting[k] ? 'done' : ''}>{waiting[k] ? '✓' : '○'} {label}{waiting[k] ? '' : ' — waiting'}</li>
              ))}
            </ul>
          </div>
        )}
        <Pager pager={lp.pager} />
        <p className="hint no-print">To save a PDF, choose “Save as PDF” in the print dialog.</p>
      </div>
      {pick && preview && (
        <div className="modal-back no-print" onMouseDown={(e) => e.target === e.currentTarget && setPreview(false)}>
          <div className="modal letter-modal" role="dialog" aria-label="Letter preview">
            <div className="modal-head">
              <h2>Letter preview</h2>
              <button type="button" className="x" aria-label="Close" onClick={() => setPreview(false)}>×</button>
            </div>
            <div className="modal-body letter-preview">{sheets}</div>
            <div className="modal-foot">
              <button type="button" className="btn ghost" onClick={() => setPreview(false)}>Close</button>
              <button type="button" className="btn" onClick={() => printAs(pick === 'all' ? 'Result letters' : `${(rows.find((x) => x.t.id === pick) || { t: { name: 'Result letters' } }).t.name} - Result letter`)}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 3v12m0 0l-4-4m4 4l4-4M4 21h16" /></svg> Download PDF</button>
            </div>
          </div>
        </div>
      )}
      {pick && createPortal(<div className="print-root">{sheets}</div>, document.body)}
    </>
  )
}
