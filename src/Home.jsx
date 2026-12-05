import { useState } from 'react'
import { useStore } from './store'

const I = {
  trainer: 'M12 12a4 4 0 100-8 4 4 0 000 8zM4 21a8 8 0 0116 0',
  head: 'M12 3l8 4v5c0 5-3.5 8-8 9-4.5-1-8-4-8-9V7l8-4zM9 12l2 2 4-4',
  student: 'M2 9l10-5 10 5-10 5L2 9zM6 11.5V16c0 1.5 3 3 6 3s6-1.5 6-3v-4.5',
  admin: 'M4 6h16M4 12h16M4 18h10',
  check: 'M5 13l4 4L19 7',
  star: 'M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9L12 3z',
  chart: 'M4 20V10M10 20V4M16 20v-8M22 20H2',
  letter: 'M4 5h16v14H4zM4 7l8 6 8-6',
  lock: 'M6 11h12v9H6zM8 11V8a4 4 0 018 0v3',
}
const Ic = ({ n, size = 22 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={I[n]} /></svg>
)

// A photo from public/home/. If the file is not there yet, a coloured tile with a caption shows instead.
function Photo({ file, caption, className = '' }) {
  const [missing, setMissing] = useState(false)
  return (
    <figure className={'home-photo ' + className}>
      {!missing && <img src={`/home/${file}`} alt={caption} loading="lazy" onError={() => setMissing(true)} />}
      {missing && <div className="home-photo-fallback"><img src="/admas-logo.png" alt="" width="64" height="64" /></div>}
      <figcaption>{caption}</figcaption>
    </figure>
  )
}

const ROLES = [
  ['trainer', 'Trainers', 'Complete your self-assessment, follow its approval and download your result letter.'],
  ['head', 'Department heads', 'Approve self-evaluations, evaluate your trainers and send each one their result letter.'],
  ['student', 'Students', 'Evaluate your trainers anonymously with the shared login for your program and department.'],
  ['admin', 'Administrators', 'Register staff, prepare assessment criteria for each program and watch every result.'],
]
const STEPS = [
  ['Prepare', 'The administrator sets up departments, programs and the assessment criteria for each.'],
  ['Evaluate', 'Students, the department head and the trainer each complete their checklist (scale 1 to 5).'],
  ['Review', 'Department heads approve or reject each submission so only reviewed feedback counts.'],
  ['Report', 'Scores combine into one result, with rankings, dashboards and a letter for every trainer.'],
]

export default function Home({ onLogin }) {
  const { trainers, allStudentEvals, deptEvals, departments, programs } = useStore()
  const stats = [
    [trainers.filter((t) => t.active).length, 'Trainers'],
    [departments.length, 'Departments'],
    [programs.length, 'Programs'],
    [allStudentEvals.length + deptEvals.length, 'Evaluations recorded'],
  ]
  return (
    <div className="home">
      <header className="home-nav">
        <a className="home-brand" href="#top"><img src="/admas-logo.png" alt="" width="42" height="42" /><span>Admas University<small>Trainer evaluation portal</small></span></a>
        <nav aria-label="Sections">
          <a href="#how">How it works</a><a href="#roles">Who it is for</a><a href="#campus">Our campus</a><a href="#contact">Contact</a>
        </nav>
        <button className="home-btn solid" onClick={onLogin}>Sign in</button>
      </header>

      <section className="home-hero" id="top">
        <div className="home-hero-text">
          <span className="home-pill">አድማስ ዩኒቨርሲቲ · Mesqel Campus</span>
          <h1>Better teaching starts with <em>honest feedback</em>.</h1>
          <p>One place where students, department heads and trainers evaluate teaching quality, so every trainer gets a fair, clear result and a path to improve.</p>
          <div className="home-cta">
            <button className="home-btn solid big" onClick={onLogin}>Sign in to the portal</button>
            <a className="home-btn ghost big" href="#how">See how it works</a>
          </div>
          <ul className="home-points">
            <li><Ic n="check" size={16} /> Anonymous student feedback</li>
            <li><Ic n="check" size={16} /> Reviewed by department heads</li>
            <li><Ic n="check" size={16} /> Result letters as PDF</li>
          </ul>
        </div>
        <div className="home-hero-art">
          <Photo file="hero.jpg" caption="Admas University community" className="hero-photo" />
          <div className="home-float f1"><Ic n="star" size={18} /><div><b>4.0+</b><small>Target rating</small></div></div>
          <div className="home-float f2"><Ic n="chart" size={18} /><div><b>3 sources</b><small>Students · Department · Self</small></div></div>
        </div>
      </section>

      <section className="home-stats" aria-label="At a glance">
        {stats.map(([v, l]) => <div key={l}><b>{v}</b><span>{l}</span></div>)}
      </section>

      <section className="home-sec" id="how">
        <h2>How it works</h2>
        <p className="home-sub">From setting the criteria to the result letter, in four simple steps.</p>
        <ol className="home-steps">
          {STEPS.map(([t, d], i) => <li key={t}><span>{i + 1}</span><h3>{t}</h3><p>{d}</p></li>)}
        </ol>
      </section>

      <section className="home-sec tint" id="roles">
        <h2>Built for everyone involved</h2>
        <p className="home-sub">Each person sees only what they need.</p>
        <div className="home-roles">
          {ROLES.map(([ic, t, d]) => (
            <article key={t}><span className="home-ic"><Ic n={ic} /></span><h3>{t}</h3><p>{d}</p><button className="home-link" onClick={onLogin}>Sign in →</button></article>
          ))}
        </div>
        <div className="home-features">
          <div><Ic n="lock" /><b>Private by design</b><span>Students never create accounts, and responses carry no identity.</span></div>
          <div><Ic n="chart" /><b>Clear dashboards</b><span>Rankings, trends and bands by department, program and semester.</span></div>
          <div><Ic n="letter" /><b>Result letters</b><span>An official-style letter for each trainer, ready to download.</span></div>
        </div>
      </section>

      <section className="home-sec" id="campus">
        <h2>Our campus and colleagues</h2>
        <p className="home-sub">The people this portal serves.</p>
        <div className="home-gallery">
          <Photo file="gallery-1.jpg" caption="Our trainers" />
          <Photo file="gallery-2.jpg" caption="Classrooms and labs" />
          <Photo file="gallery-3.jpg" caption="Department teams" />
          <Photo file="gallery-4.jpg" caption="Mesqel Campus" />
        </div>
      </section>

      <section className="home-banner">
        <div><h2>Ready to take part?</h2><p>Sign in with the login your institution gave you.</p></div>
        <button className="home-btn light big" onClick={onLogin}>Sign in</button>
      </section>

      <footer className="home-foot" id="contact">
        <div className="home-brand"><img src="/admas-logo.png" alt="" width="46" height="46" /><span>Admas University<small>Mesqel Campus</small></span></div>
        <div><b>Contact</b><span>011-550-88-08 / 10</span><span>0115-51-20-69 · Fax 0115-50-89-01</span><span>academicvp@admasuniversity.edu.et</span></div>
        <div><b>Address</b><span>2618 Addis Ababa, Ethiopia</span><span>www.admasuniversity.edu.et</span></div>
        <p>© 2026 Admas University. Trainer evaluation portal (prototype).</p>
      </footer>
    </div>
  )
}
