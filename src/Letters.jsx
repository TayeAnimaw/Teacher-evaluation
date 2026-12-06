import { useState } from 'react'
import { createPortal } from 'react-dom'
import { useStore } from './store'
import { usePaged, Pager } from './Pager'
import { SEMESTERS, YEARS, avg, gradeLabel } from './data'

const mean = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0)

// Student and department scores for one trainer, optionally limited to a period.
function letterScores(id, { studentEvals, deptEvals }, year, semester) {
  const ok = (e) => e.trainerId === id && (!year || e.year === year) && (!semester || e.semester === semester)
  const s = mean(studentEvals.filter(ok).map((e) => avg(e.ratings)))
  const d = mean(deptEvals.filter(ok).map((e) => avg(e.ratings)))
  const parts = [s, d].filter(Boolean)
  return { student: s, dept: d, total: mean(parts) }
}

// Sample round stamp for the campus dean's office (placeholder, not an official seal).
function Stamp() {
  return (
    <svg className="stamp" viewBox="0 0 120 120" width="110" height="110" role="img" aria-label="Sample stamp: Admas University, Meskel Campus">
      <defs><path id="stamp-arc" d="M60 60 m-44 0 a44 44 0 1 1 88 0 a44 44 0 1 1 -88 0" /></defs>
      <circle cx="60" cy="60" r="56" fill="none" stroke="#1d4ed8" strokeWidth="3" />
      <circle cx="60" cy="60" r="38" fill="none" stroke="#1d4ed8" strokeWidth="1.5" />
      <text fontSize="10.5" fontWeight="700" fill="#1d4ed8" letterSpacing="1.2"><textPath href="#stamp-arc" startOffset="2%">ADMAS UNIVERSITY · MESKEL CAMPUS ·</textPath></text>
      <text x="60" y="56" textAnchor="middle" fontSize="9" fontWeight="700" fill="#1d4ed8">CAMPUS DEAN</text>
      <text x="60" y="68" textAnchor="middle" fontSize="8" fill="#1d4ed8">SAMPLE</text>
    </svg>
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
        {year || 'All years'}{semester ? `, semester ${semester}` : ''} — your performance was evaluated by your students and by the
        department. The result is shown below. The overall score is the average of the student score and the department score (scale 1–5).
      </p>
      <table>
        <thead><tr><th>No.</th><th>Evaluated by</th><th>Score (out of 5)</th><th>Remark</th></tr></thead>
        <tbody>
          <tr><td>1</td><td>Students</td><td>{f2(scores.student)}</td><td>{gradeLabel(scores.student)}</td></tr>
          <tr><td>2</td><td>Department head</td><td>{f2(scores.dept)}</td><td>{gradeLabel(scores.dept)}</td></tr>
          <tr className="sum"><td /><td>Overall (average)</td><td>{f2(scores.total)}</td><td>{gradeLabel(scores.total)}</td></tr>
        </tbody>
      </table>
      <p>Thank you for your work. Please continue to improve on the areas where your score is lower.</p>
      <div className="letter-sign"><b>{head.name}</b><span>Department Head, {dept}</span><span className="line">Signature: ______________</span></div>
      <div className="letter-dean">
        <Stamp />
        <div><b>Tadese Sewunet</b><span>Meskel Campus Dean</span><span>Admas University</span></div>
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
          <thead><tr><th>Trainer</th><th>Department</th><th>Student</th><th>Department</th><th>Letter score</th><th>{own ? 'Result letter' : 'Letter'}</th></tr></thead>
          <tbody>
            {lp.rows.map(({ t, s }) => (
              <tr key={t.id}>
                <td>{t.name}</td><td>{t.dept}</td><td>{f2(s.student)}</td><td>{f2(s.dept)}</td><td><b>{f2(s.total)}</b></td>
                <td className="actions">
                  <button type="button" className="ib" data-tip="Preview letter" aria-label="Preview letter" onClick={() => { setPick(t.id); setPreview(true) }}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 15a3 3 0 100-6 3 3 0 000 6z" /></svg></button>
                  <button type="button" className="ib good" data-tip="Download PDF" aria-label="Download PDF" disabled={!s.total} onClick={() => { setPick(t.id); setPreview(false); setTimeout(() => window.print(), 50) }}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 3v12m0 0l-4-4m4 4l4-4M4 21h16" /></svg></button>
                </td>
              </tr>
            ))}
            {!rows.length && <tr><td colSpan="6">No trainers match.</td></tr>}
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
