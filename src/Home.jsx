import { useState } from 'react'
import { useStore } from './store'
import { Scene, Reveal, CountUp } from './Art'
import PoweredBy from './PoweredBy'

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
function Photo({ file, caption, kind = 'hero', className = '' }) {
  const [missing, setMissing] = useState(false)
  return (
    <figure className={'home-photo ' + className}>
      {!missing && <img src={`/home/${file}`} alt={caption} loading="lazy" onError={() => setMissing(true)} />}
      {missing && <Scene kind={kind} className="home-photo-art" label={caption} />}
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
const VALUES = ['Fair', 'Anonymous', 'Reviewed', 'Transparent', 'Constructive', 'Respectful', 'Data-driven', 'Improving together']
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
          <a href="#how">How it works</a><a href="#roles">Who it is for</a>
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
          <Photo file="hero.jpg" kind="hero" caption="Students, trainers and department heads working together" className="hero-photo" />
          <div className="home-float f1"><Ic n="star" size={18} /><div><b>4.0+</b><small>Target rating</small></div></div>
          <div className="home-float f2"><Ic n="chart" size={18} /><div><b>3 sources</b><small>Students · Department · Self</small></div></div>
        </div>
      </section>

      <section className="home-stats" aria-label="At a glance">
        {stats.map(([v, l]) => <div key={l}><b><CountUp to={v} /></b><span>{l}</span></div>)}
      </section>

      <div className="home-marquee" aria-hidden="true"><div>{[0, 1].map((k) => <span key={k}>{VALUES.map((v) => <em key={v + k}>{v}</em>)}</span>)}</div></div>

      <section className="home-sec home-why">
        <Reveal className="home-why-art"><Scene kind="stars" className="home-why-scene" label="Stars rating illustration" /></Reveal>
        <Reveal delay={0.1}>
          <h2>Why we evaluate</h2>
          <p>Good teaching is the heart of every classroom. When students, department heads and trainers all have a voice, strengths become visible and improvements become practical, not personal.</p>
          <p>This portal turns every checklist into a fair, balanced result: students count for half, the department for thirty percent and the trainer's own reflection for twenty. Nothing counts until a department head has reviewed it.</p>
          <button className="home-btn solid" onClick={onLogin}>Get started</button>
        </Reveal>
      </section>

      <section className="home-sec" id="how">
        <Reveal><h2>How it works</h2>
        <p className="home-sub">From setting the criteria to the result letter, in four simple steps.</p></Reveal>
        <ol className="home-steps">
          {STEPS.map(([t, d], i) => <Reveal as="li" key={t} delay={i * 0.1}><span>{i + 1}</span><h3>{t}</h3><p>{d}</p></Reveal>)}
        </ol>
      </section>

      <section className="home-sec tint" id="roles">
        <h2>Built for everyone involved</h2>
        <p className="home-sub">Each person sees only what they need.</p>
        <div className="home-roles">
          {ROLES.map(([ic, t, d]) => (
            <Reveal as="article" key={t} delay={ROLES.findIndex((r) => r[1] === t) * 0.08}><span className="home-ic"><Ic n={ic} /></span><h3>{t}</h3><p>{d}</p></Reveal>
          ))}
        </div>
        <div className="home-features">
          <div><Ic n="lock" /><b>Private by design</b><span>Students never create accounts, and responses carry no identity.</span></div>
          <div><Ic n="chart" /><b>Clear dashboards</b><span>Rankings, trends and bands by department, program and semester.</span></div>
          <div><Ic n="letter" /><b>Result letters</b><span>An official-style letter for each trainer, ready to download.</span></div>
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
        <p>© 2026 Admas University. Trainer evaluation portal (prototype). <PoweredBy className="powered-foot" /></p>
      </footer>
    </div>
  )
}
