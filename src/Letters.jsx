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
  const s = mean(studentEvals.filter(ok).map((e) => avg(e.ratings)))
  const d = mean(deptEvals.filter(ok).map((e) => avg(e.ratings)))
  const f = mean((selfEvals || []).filter((e) => ok(e) && e.status === 'approved').map((e) => avg(e.ratings)))
  const parts = [[s, 50], [d, 30], [f, 20]].filter(([v]) => v)
  const w = parts.reduce((x, [, k]) => x + k, 0)
  return { student: s, dept: d, self: f, total: w ? parts.reduce((x, [v, k]) => x + v * k, 0) / w : 0 }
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
const SCRIBBLES = [
  'M4 38c6-22 12-34 18-30s-8 28-2 28 12-22 18-22-4 18 2 18 10-14 16-14 2 10 8 10 12-8 20-14c6-4 10-2 4 4s-14 10-22 10',
  'M4 30c10-24 20-26 22-16s-10 24-4 24 14-30 22-30 0 24 8 24 12-16 18-16 0 12 10 12 14-6 24-12c8-4 12 0 6 4s-16 8-26 8',
]
function DigitalSig({ variant = 0, date }) {
  return (
    <div className="dsig">
      <svg viewBox="0 0 150 48" width="150" height="48" aria-hidden="true"><path d={SCRIBBLES[variant]} fill="none" stroke="#1e3a8a" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
      <small>Digitally signed · {date}</small>
    </div>
  )
}

const CC = ['Abubekir Abdu', 'Chalachew Argaw', 'Taye Animaw', 'Central Human Resource', 'Campus Dean Office']

const f2 = (v) => (v ? v.toFixed(2) : '—')

// The evaluation result notification sent to a trainer (Admas University letter layout).
function LetterSheet({ trainer, scores, year, semester, head, dept, date }) {
  return (
    <section className="letter-sheet">
      <div className="letter-head">
        <img src="/admas-logo.png" alt="" width="84" height="84" />
        <div>
          <b>አድማስ ዩኒቨርሲቲ · Admas University</b>
          <span>Mesqel Campus · {dept || 'Department'}</span>
        </div>
      </div>
      <div className="letter-meta"><span>ቀን፡ {date}</span><span>Date: {date}</span></div>
      <p><b>ለ፡ {trainer.name}</b> (To: {trainer.name})<br />{trainer.dept} department</p>
      <p><b>ጉዳዩ፡- የግምገማ ውጤት ስለማሳወቅ</b><br />Subject: Notification of evaluation result</p>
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
          <DigitalSig variant={0} date={date} />
          <span className="line" />
          <span>Department Head, {dept}</span>
        </div>
        <div className="sig-box">
          <b>Tadese Sewunet</b>
          <DigitalSig variant={1} date={date} />
          <span className="line" />
          <span>Meskel Campus Dean, Admas University</span>
        </div>
        <Stamp />
      </div>
      <p className="letter-cc"><b>CC:</b> {CC.join(' · ')}</p>
    </section>
  )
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
  const rows = list.map((t) => ({ t, s: letterScores(t.id, store, year, semester) }))
  const [preview, setPreview] = useState(false)
  const lp = usePaged(rows, 10)
  const shown = pick === 'all' ? rows : rows.filter((r) => r.t.id === pick)
  const sheets = shown.map(({ t, s }) => <LetterSheet key={t.id} trainer={t} scores={s} year={year} semester={semester} head={store.users.find((u) => u.role === 'head' && u.active && u.dept === t.dept) || { name: 'Department Head' }} date={date} dept={dept || t.dept} />)
  return (
    <>
      <div className="panel">
        <div className="toolbar pad no-print">
          {!own && <input type="search" style={{ width: 240 }} placeholder="Search trainer…" aria-label="Search trainer" value={q} onChange={(e) => setQ(e.target.value)} />}
          {!own && !dept && <select value={dsel} onChange={(e) => setDsel(e.target.value)} aria-label="Department"><option value="">All departments</option>{store.deptNames.map((d) => <option key={d}>{d}</option>)}</select>}
          <select value={year} onChange={(e) => setYear(e.target.value)} aria-label="Year"><option value="">All years</option>{YEARS.map((y) => <option key={y}>{y}</option>)}</select>
          <select value={semester} onChange={(e) => setSemester(e.target.value)} aria-label="Semester"><option value="">All semesters</option>{SEMESTERS.map((s) => <option key={s}>{s}</option>)}</select>
          <button className="btn" disabled={!rows.length} onClick={() => { setPick('all'); setPreview(false); setTimeout(() => window.print(), 50) }}>{own ? "Download my letter (PDF)" : "Download all (PDF)"}</button>
        </div>
        <div className="table-wrap"><table className="table">
          <thead><tr><th>Trainer</th><th>Department</th><th>Student</th><th>Department</th><th>Self</th><th>Letter score</th><th>{own ? 'Result letter' : 'Letter'}</th></tr></thead>
          <tbody>
            {lp.rows.map(({ t, s }) => (
              <tr key={t.id}>
                <td>{t.name}</td><td>{t.dept}</td><td>{f2(s.student)}</td><td>{f2(s.dept)}</td><td>{f2(s.self)}</td><td><b>{f2(s.total)}</b></td>
                <td className="actions">
                  <button type="button" className="ib" data-tip="Preview letter" aria-label="Preview letter" onClick={() => { setPick(t.id); setPreview(true) }}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 15a3 3 0 100-6 3 3 0 000 6z" /></svg></button>
                  <button type="button" className="ib good" data-tip="Download PDF" aria-label="Download PDF" disabled={!s.total} onClick={() => { setPick(t.id); setPreview(false); setTimeout(() => window.print(), 50) }}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 3v12m0 0l-4-4m4 4l4-4M4 21h16" /></svg></button>
                </td>
              </tr>
            ))}
            {!rows.length && <tr><td colSpan="7">No trainers match.</td></tr>}
          </tbody>
        </table></div>
        <Pager pager={lp.pager} />
        <p className="hint no-print">“Download PDF” opens the print dialog — choose “Save as PDF” as the destination.</p>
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
              <button type="button" className="btn" onClick={() => window.print()}>Download PDF</button>
            </div>
          </div>
        </div>
      )}
      {pick && createPortal(<div className="print-root">{sheets}</div>, document.body)}
    </>
  )
}
