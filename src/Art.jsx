import { useEffect, useRef, useState } from 'react'

// Hand-built SVG illustrations (no image files needed) with gentle CSS motion.
const SKIN = ['#f1c9a5', '#c68a5b', '#8d5a3b', '#e0ac82']
const Person = ({ x, y, s = 1, skin = 0, shirt = '#2563eb', hair = '#1e293b', delay = 0 }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}><g className="art-bob" style={{ animationDelay: `${delay}s` }}>
    <path d="M-34 70c0-30 14-44 34-44s34 14 34 44v8h-68z" fill={shirt} />
    <rect x="-7" y="14" width="14" height="16" rx="6" fill={SKIN[skin]} />
    <circle cx="0" cy="0" r="19" fill={SKIN[skin]} />
    <path d="M-20 -3c0-17 10-23 21-22 12 1 19 9 19 21-8-8-22-12-40 1z" fill={hair} />
  </g></g>
)
const Stars = ({ x, y, n = 5, lit = 5, size = 11 }) => (
  <g transform={`translate(${x} ${y})`}>
    {Array.from({ length: n }, (_, i) => (
      <path key={i} transform={`translate(${i * (size * 1.5)} 0) scale(${size / 12})`} d="M12 2l2.9 6.3 6.9.8-5.1 4.7 1.4 6.8L12 17.2 5.9 20.6l1.4-6.8L2.2 9.1l6.9-.8z" fill={i < lit ? '#fbbf24' : 'rgba(255,255,255,.35)'} />
    ))}
  </g>
)
const Card = ({ x: x0, y: y0, w: w0 = 150, h = 74, delay = 0, lit = 5, label }) => {
  const x = +x0, y = +y0, w = +w0
  return (
  <g className="art-float" style={{ animationDelay: `${delay}s` }}>
    <rect x={x} y={y} width={w} height={h} rx="14" fill="#fff" opacity=".96" />
    <rect x={x + 14} y={y + 14} width={w * 0.5} height="8" rx="4" fill="#cbd5e1" />
    <rect x={x + 14} y={y + 30} width={w * 0.32} height="6" rx="3" fill="#e2e8f0" />
    <Stars x={x + 14} y={y + 46} lit={lit} size={10} />
    {label && <text x={x + w - 14} y={y + 26} textAnchor="end" fontSize="15" fontWeight="800" fill="#1d4ed8">{label}</text>}
  </g>
  )
}
const Bg = ({ id, a = '#0b2447', b = '#2563eb' }) => (
  <>
    <defs>
      <linearGradient id={id} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor={a} /><stop offset="1" stopColor={b} /></linearGradient>
    </defs>
    <rect width="480" height="360" fill={`url(#${id})`} />
    <circle cx="410" cy="60" r="90" fill="#fff" opacity=".07" className="art-pulse" />
    <circle cx="60" cy="320" r="120" fill="#fff" opacity=".06" className="art-pulse" style={{ animationDelay: '1.5s' }} />
  </>
)

const SCENES = {
  hero: (
    <>
      <Bg id="g-hero" a="#0a2a5e" b="#2f6df0" />
      <g opacity=".5">{[0, 1, 2, 3, 4, 5].map((i) => <circle key={i} cx={30 + i * 85} cy={40 + (i % 3) * 18} r="2.5" fill="#fff" className="art-twinkle" style={{ animationDelay: `${i * 0.4}s` }} />)}</g>
      <path d="M0 300c80-30 160-30 240-8s160 26 240-6V360H0z" fill="#0b2447" opacity=".55" />
      <rect x="150" y="150" width="180" height="120" rx="10" fill="#e8efff" />
      <rect x="160" y="160" width="160" height="94" rx="6" fill="#fff" />
      {[0, 1, 2, 3].map((i) => <rect key={i} x={174 + i * 34} y={238 - (i + 1) * 14 - (i % 2) * 8} width="22" height={(i + 1) * 14 + (i % 2) * 8} rx="4" fill={['#93c5fd', '#60a5fa', '#3b82f6', '#2563eb'][i]} className="art-grow" style={{ animationDelay: `${i * 0.18}s` }} />)}
      <rect x="170" y="172" width="70" height="7" rx="3.5" fill="#cbd5e1" />
      <path d="M250 270h-20l-6 22h32z" fill="#cbd5e1" />
      <Person x="90" y="205" s="1.15" skin={1} shirt="#fb923c" delay={0.2} />
      <Person x="390" y="210" s="1.15" skin={0} shirt="#22c55e" hair="#7c2d12" delay={0.6} />
      <Card x="22" y="70" delay={0} lit={5} label="4.8" />
      <Card x="310" y="52" delay={1} lit={4} label="4.5" w={140} />
      <g className="art-float" style={{ animationDelay: '.5s' }}><circle cx="410" cy="150" r="26" fill="#fbbf24" /><path d="M399 150l8 8 15-17" stroke="#fff" strokeWidth="5" fill="none" strokeLinecap="round" strokeLinejoin="round" /></g>
    </>
  ),
  trainers: (
    <>
      <Bg id="g-tr" a="#0f3d3e" b="#14b8a6" />
      <rect x="40" y="70" width="400" height="12" rx="6" fill="#fff" opacity=".18" />
      <rect x="70" y="95" width="210" height="130" rx="10" fill="#f8fafc" />
      <path d="M90 190l40-45 30 28 40-60 50 45" stroke="#14b8a6" strokeWidth="6" fill="none" strokeLinecap="round" strokeLinejoin="round" className="art-draw" />
      <Person x="355" y="195" s="1.5" skin={2} shirt="#0ea5e9" delay={0.3} />
      <Person x="110" y="280" s=".95" skin={3} shirt="#f43f5e" hair="#451a03" delay={0.5} />
      <Person x="210" y="285" s=".95" skin={0} shirt="#a855f7" delay={0.9} />
      <Card x="300" y="260" w={150} h={70} delay={.4} lit={5} label="5.0" />
    </>
  ),
  classroom: (
    <>
      <Bg id="g-cl" a="#3b1d78" b="#7c3aed" />
      <rect x="50" y="40" width="380" height="150" rx="10" fill="#1e1b4b" opacity=".6" />
      <rect x="62" y="52" width="356" height="126" rx="6" fill="#f8fafc" />
      <path d="M85 150c40-60 60 20 100-30s60 10 110-10 70-20 105 5" stroke="#7c3aed" strokeWidth="5" fill="none" className="art-draw" strokeLinecap="round" />
      <rect x="85" y="68" width="110" height="8" rx="4" fill="#cbd5e1" />
      {[90, 190, 290, 390].map((x, i) => (
        <g key={x}><Person x={x} y={248} s=".85" skin={i % 4} shirt={['#f59e0b', '#22c55e', '#ec4899', '#38bdf8'][i]} delay={i * 0.3} /><rect x={x - 38} y={300} width="76" height="12" rx="5" fill="#ddd6fe" /></g>
      ))}
    </>
  ),
  team: (
    <>
      <Bg id="g-tm" a="#7a1f3d" b="#f43f5e" />
      <circle cx="240" cy="165" r="105" fill="#fff" opacity=".12" className="art-spin" />
      <circle cx="240" cy="165" r="70" fill="#fff" opacity=".16" />
      <Person x="240" y="150" s="1.25" skin={1} shirt="#1d4ed8" delay={0} />
      <Person x="120" y="215" s="1" skin={0} shirt="#16a34a" delay={0.4} />
      <Person x="360" y="215" s="1" skin={2} shirt="#f59e0b" delay={0.8} />
      <Person x="60" y="290" s=".8" skin={3} shirt="#a855f7" delay={1.1} />
      <Person x="420" y="290" s=".8" skin={0} shirt="#06b6d4" delay={1.4} />
      <Stars x={190} y={316} size={13} />
    </>
  ),
  campus: (
    <>
      <Bg id="g-cp" a="#8a4b08" b="#f59e0b" />
      <circle cx="380" cy="75" r="34" fill="#fde68a" className="art-pulse" />
      <path d="M0 290c90-40 190-30 260-10s150 18 220-12V360H0z" fill="#92400e" opacity=".35" />
      <rect x="130" y="130" width="220" height="160" fill="#fff7ed" />
      <path d="M115 132l125-62 125 62z" fill="#9a3412" />
      <rect x="226" y="200" width="28" height="90" rx="4" fill="#9a3412" />
      {[150, 192, 270, 312].map((x) => <rect key={x} x={x} y="160" width="22" height="34" rx="3" fill="#fdba74" />)}
      {[150, 192, 270, 312].map((x) => <rect key={'b' + x} x={x} y="220" width="22" height="34" rx="3" fill="#fdba74" />)}
      <path d="M240 70V40" stroke="#7c2d12" strokeWidth="3" /><path d="M240 40h30l-8 8 8 8h-30z" fill="#dc2626" className="art-wave" />
      <circle cx="70" cy="270" r="30" fill="#16a34a" /><rect x="66" y="290" width="8" height="30" fill="#78350f" />
      <circle cx="420" cy="275" r="26" fill="#22c55e" /><rect x="416" y="293" width="8" height="28" fill="#78350f" />
    </>
  ),
  chart: (
    <>
      <Bg id="g-ch" a="#0b2447" b="#0ea5e9" />
      {[0, 1, 2, 3, 4, 5].map((i) => <rect key={i} x={70 + i * 56} y={290 - (60 + ((i * 47) % 110))} width="34" height={60 + ((i * 47) % 110)} rx="7" fill="#fff" opacity={0.55 + i * 0.07} className="art-grow" style={{ animationDelay: `${i * 0.12}s` }} />)}
      <path d="M60 250l70-50 60 20 80-80 70 30 80-70" stroke="#fde047" strokeWidth="6" fill="none" strokeLinecap="round" strokeLinejoin="round" className="art-draw" />
      <circle cx="380" cy="80" r="9" fill="#fde047" className="art-pulse" />
    </>
  ),
  building: (
    <>
      <Bg id="g-bd" a="#1e3a8a" b="#6366f1" />
      {[0, 1, 2].map((i) => (
        <g key={i} className="art-float" style={{ animationDelay: `${i * 0.5}s` }}>
          <rect x={70 + i * 130} y={150 - i * 22} width="100" height={150 + i * 22} rx="8" fill="#e0e7ff" />
          {[0, 1, 2, 3].map((r) => [0, 1].map((c) => <rect key={r + '-' + c} x={85 + i * 130 + c * 42} y={170 - i * 22 + r * 40} width="28" height="22" rx="4" fill="#818cf8" />))}
        </g>
      ))}
    </>
  ),
  checklist: (
    <>
      <Bg id="g-ck" a="#064e3b" b="#10b981" />
      <rect x="130" y="40" width="220" height="285" rx="16" fill="#fff" />
      {[0, 1, 2, 3, 4].map((i) => (
        <g key={i}>
          <rect x="152" y={72 + i * 50} width="26" height="26" rx="7" fill={i < 4 ? '#10b981' : '#e2e8f0'} className="art-pulse" style={{ animationDelay: `${i * 0.25}s` }} />
          {i < 4 && <path d={`M158 ${85 + i * 50}l6 6 9-12`} stroke="#fff" strokeWidth="3.5" fill="none" strokeLinecap="round" strokeLinejoin="round" />}
          <rect x="192" y={78 + i * 50} width={120 - (i % 3) * 22} height="8" rx="4" fill="#cbd5e1" />
          <rect x="192" y={92 + i * 50} width={80 - (i % 2) * 20} height="6" rx="3" fill="#e2e8f0" />
        </g>
      ))}
    </>
  ),
  letter: (
    <>
      <Bg id="g-lt" a="#312e81" b="#8b5cf6" />
      <g className="art-float"><rect x="110" y="70" width="260" height="210" rx="10" fill="#fff" /><rect x="135" y="98" width="110" height="10" rx="5" fill="#c7d2fe" />
        {[0, 1, 2, 3].map((i) => <rect key={i} x="135" y={128 + i * 24} width={210 - (i % 2) * 40} height="7" rx="3.5" fill="#e2e8f0" />)}
        <circle cx="320" cy="240" r="28" fill="none" stroke="#dc2626" strokeWidth="4" opacity=".8" /><path d="M306 240l10 10 18-22" stroke="#dc2626" strokeWidth="4" fill="none" strokeLinecap="round" strokeLinejoin="round" /></g>
    </>
  ),
  stars: (
    <>
      <Bg id="g-st" a="#92400e" b="#f59e0b" />
      <Stars x={70} y={150} size={30} />
      <Card x={60} y={220} w={170} delay={0.2} lit={5} label="5.0" />
      <Card x={250} y={50} w={170} delay={0.8} lit={4} label="4.0" />
      <Person x="390" y="250" s="1.1" skin={1} shirt="#0ea5e9" delay={0.4} />
    </>
  ),
}

export function Scene({ kind = 'hero', className = '', label }) {
  return (
    <svg className={'art ' + className} viewBox="0 0 480 360" role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true} preserveAspectRatio="xMidYMid slice">
      {SCENES[kind] || SCENES.hero}
    </svg>
  )
}

// Fades its children up once they scroll into view.
export function Reveal({ children, delay = 0, as: Tag = 'div', className = '' }) {
  const ref = useRef(null)
  const [on, setOn] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el || !('IntersectionObserver' in window)) { setOn(true); return }
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setOn(true); io.disconnect() } }, { threshold: 0.15 })
    io.observe(el)
    return () => io.disconnect()
  }, [])
  return <Tag ref={ref} className={`reveal ${on ? 'in' : ''} ${className}`} style={{ transitionDelay: `${delay}s` }}>{children}</Tag>
}

// Counts up to a number when it first scrolls into view.
export function CountUp({ to }) {
  const ref = useRef(null)
  const [v, setV] = useState(0)
  useEffect(() => {
    const el = ref.current
    let raf
    const run = () => {
      const t0 = performance.now()
      const step = (t) => { const p = Math.min(1, (t - t0) / 1100); setV(Math.round(to * (1 - (1 - p) ** 3))); if (p < 1) raf = requestAnimationFrame(step) }
      raf = requestAnimationFrame(step)
    }
    if (!el || !('IntersectionObserver' in window)) { setV(to); return }
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { run(); io.disconnect() } }, { threshold: 0.4 })
    io.observe(el)
    return () => { io.disconnect(); cancelAnimationFrame(raf) }
  }, [to])
  return <span ref={ref}>{v}</span>
}

// Intro banner shown at the top of every page after sign-in.
const BANNERS = {
  dash: ['chart', 'See the whole picture', 'Averages, rankings and trends from students, department heads and trainers, brought together in one place.'],
  top: ['stars', 'Celebrating great teaching', 'Trainers are ranked by their overall result across every evaluation source.'],
  trainers: ['trainers', 'Know your trainers', 'Open any trainer to see every evaluation behind their score, one response at a time.'],
  depts: ['building', 'Organise the campus', 'Departments hold the head, the trainers, the fields of profession and the units that are taught.'],
  programs: ['campus', 'Programs and student access', 'Each program has its own criteria and one shared student login per department.'],
  templates: ['checklist', 'Reusable checklists', 'Keep ready-made evaluation checklists and load them into any program in one click.'],
  criteria: ['checklist', 'Shape the questions', 'Choose a program, then prepare the checklists for students, the department and the trainer.'],
  users: ['team', 'The people behind the portal', 'Register trainers, department heads and administrators, and switch accounts on or off.'],
  letters: ['letter', 'Result letters', 'An official-style letter for every trainer, ready to preview and save as PDF.'],
  approve: ['checklist', 'Review with care', 'Only reviewed feedback counts. Approve or reject each submission with a short note.'],
  deptEval: ['stars', 'Give your evaluation', 'Rate each trainer in your department against the same checklist students see.'],
  self: ['classroom', 'Reflect on your teaching', 'Rate your own delivery honestly. Your department head reviews it before it counts.'],
  mine: ['checklist', 'Track your submissions', 'See which self-evaluations are waiting, approved or need another look.'],
  results: ['chart', 'Your results', 'A clear view of what students, your department and you think about your training.'],
  eval: ['classroom', 'Your voice matters', 'Share anonymous feedback so trainers can keep improving. It takes about two minutes.'],
}
export function PageBanner({ page }) {
  const b = BANNERS[page]
  if (!b) return null
  return (
    <section className="page-banner" key={page}>
      <div><h2>{b[1]}</h2><p>{b[2]}</p></div>
      <Scene kind={b[0]} className="page-banner-art" />
    </section>
  )
}
