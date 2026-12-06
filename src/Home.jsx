import { useEffect, useState } from 'react'
import { useStore } from './store'
import { Reveal, CountUp } from './Art'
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

const SLIDES = [
  { file: 'campus-walkway.jpeg', tag: 'Our campus, our community', pre: 'Better teaching starts with ', em: 'honest feedback', post: '.', text: 'One place where students, department heads and trainers evaluate teaching quality, so every trainer gets a fair, clear result and a path to improve.' },
  { file: 'classroom-learning.jpeg', tag: 'Learning happens together', pre: 'Every voice in the classroom ', em: 'shapes better learning', post: '.', text: 'Students share anonymous feedback in minutes, and trainers see exactly what helps them grow.' },
  { file: 'team-meeting.jpeg', tag: 'Quality, reviewed with care', pre: 'Fair results, ', em: 'reviewed by your department', post: '.', text: 'Department heads approve each submission, so only checked feedback counts towards a trainer’s result.' },
]

// Full-width hero background that crossfades (with a slow zoom) every few seconds.
function Slideshow({ i, setI }) {
  const go = (d) => setI((n) => (n + d + SLIDES.length) % SLIDES.length)
  return (
    <>
      <div className="hero-slides" aria-hidden="true">
        {SLIDES.map((sl, k) => <div key={sl.file} className={'hero-slide ' + (k === i ? 'on' : '')} style={{ backgroundImage: `url(/home/${sl.file})` }} />)}
        <div className="hero-shade" />
      </div>
      <div className="hero-caption">
        <div className="hero-ctrl">
          <button onClick={() => go(-1)} aria-label="Previous picture">‹</button>
          {SLIDES.map((sl, k) => <button key={sl.file} className={'dot ' + (k === i ? 'on' : '')} onClick={() => setI(k)} aria-label={'Show: ' + sl.tag} />)}
          <button onClick={() => go(1)} aria-label="Next picture">›</button>
          <span className="hero-tag">{SLIDES[i].tag}</span>
        </div>
      </div>
    </>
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
  const [slide, setSlide] = useState(0)
  const [paused, setPaused] = useState(false)
  useEffect(() => {
    if (paused) return
    const t = setTimeout(() => setSlide((n) => (n + 1) % SLIDES.length), 7000)
    return () => clearTimeout(t)
  }, [slide, paused])
  const cur = SLIDES[slide]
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

      <section className="home-hero" id="top" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
        <div className="home-hero-text">
          <span className="home-pill">አድማስ ዩኒቨርሲቲ · Mesqel Campus</span>
          <div key={slide} className="hero-copy">
            <h1>{cur.pre}<em>{cur.em}</em>{cur.post}</h1>
            <p>{cur.text}</p>
          </div>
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
        <Slideshow i={slide} setI={setSlide} />
      </section>

      <section className="home-stats" aria-label="At a glance">
        {stats.map(([v, l]) => <div key={l}><b><CountUp to={v} /></b><span>{l}</span></div>)}
      </section>

      <div className="home-marquee" aria-hidden="true"><div>{[0, 1].map((k) => <span key={k}>{VALUES.map((v) => <em key={v + k}>{v}</em>)}</span>)}</div></div>

      <section className="home-sec home-why">
        <Reveal className="home-why-art"><img src="/home/team-meeting.jpeg" alt="Department colleagues reviewing teaching quality together" loading="lazy" /></Reveal>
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
