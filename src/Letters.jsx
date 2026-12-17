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

const CC = ['Campus Dean Office', 'Campus Assistant Administration Office', 'Central Human Resource Administration']

const f2 = (v) => (v ? v.toFixed(2) : '—')

// The evaluation result memo sent to an instructor, in the Admas University memo format.
function LetterSheet({ trainer, scores, year, semester, head, dept, date }) {
  const d = dept || trainer.dept || ''
  const period = `${semester ? `semester ${semester}` : 'all semesters'}${year ? ` of ${year}` : ''}`
  return (
    <section className="letter-sheet memo">
      <table className="memo-head">
        <colgroup><col style={{ width: '14%' }} /><col style={{ width: '38%' }} /><col style={{ width: '30%' }} /><col style={{ width: '18%' }} /></colgroup>
        <tr>
          <td rowSpan="1" className="memo-logo"><img src="/admas-logo.png" alt="" /></td>
          <td>Company name: Admas University</td>
          <td colSpan="2">Document No.: Adm/AU001/068</td>
        </tr>
        <tr className="memo-sub">
          <td colSpan="2"><i>Title: Memo writing format</i></td>
          <td>Edition No.: 1 &nbsp; Year: 2022</td>
          <td>Page: 1 of 1</td>
        </tr>
      </table>
      <p className="memo-line"><b>To:</b> {trainer.name}</p>
      <p className="memo-line"><b>From:</b> {d} Department</p>
      <p className="memo-line"><b>Date:</b> {date}</p>
      <p className="memo-subject"><b><i>Subject:- <u>Notification of the {period} evaluation result.</u></i></b></p>
      <p>
        It is known that you are serving as an instructor at Admas University, Meskel Campus, in the {d} department.
        Accordingly, regarding your work performance in {period}, you have achieved the evaluation result shown in the table below,
        from the evaluation by your department head and by the students you teach, together with your own self-evaluation.
        The average result is the weighted average of the available scores (students 50%, department 30%, self 20%) on a scale of 1–5; only approved evaluations are counted.
      </p>
      <table className="memo-result">
        <tr>
          <th>Average student evaluation score</th><th>Average department head evaluation score</th><th>Self-evaluation score</th><th>Average result</th><th>Remark</th>
        </tr>
        <tr>
          <td>{f2(scores.student)}</td><td>{f2(scores.dept)}</td><td>{f2(scores.self)}</td><td>{f2(scores.total)}</td><td>{gradeLabel(scores.total)}</td>
        </tr>
      </table>
      <p>
        Therefore, by reviewing your performance in the previous semester, please strengthen your strong points, and review and correct
        your weaker areas in consultation with your colleagues and your students, so that you achieve better performance next semester. This is a kind request.
      </p>
      <p className="memo-cc"><b><u>CC:</u></b></p>
      <ul className="memo-cc-list">{CC.map((c) => <li key={c}>{c}</li>)}</ul>
      <div className="memo-sign"><b>{head.name}</b><b>{d} Department Head</b></div>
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
