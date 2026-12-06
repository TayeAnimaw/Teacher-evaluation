import { createContext, useContext, useEffect, useState } from 'react'
import {
  DEMO_USERS, DEPARTMENTS, TEMPLATES, isCounted, FIELDS, SEED_PROGRAMS, SEED_UNITS, TRAINERS, buildSeedCriteria, templateCriteria,
} from './data'

const Ctx = createContext(null)
export const useStore = () => useContext(Ctx)

const KEY = 'teacherevaluation.v11'
const STUDENT_PREFIX = '__student:'

// Programs each seeded trainer teaches (everyone teaches TVET; some also teach Degree / Masters).
const EXTRA_PROGRAMS = {
  t1: ['p-degree'], t3: ['p-degree'], t6: ['p-degree', 'p-masters'], t7: ['p-degree'],
  t8: ['p-masters'], t10: ['p-degree'], t11: ['p-degree', 'p-masters'],
}

const deptSlug = (name) => {
  const w = name.trim().split(/\s+/).filter((x) => x.toLowerCase() !== 'and')
  return (w.length > 1 ? w.map((x) => x[0]).join('') : w[0]).toLowerCase()
}
const accessLogin = (program, dept) => {
  const username = `${program.name.toLowerCase().replace(/\s+/g, '')}-${deptSlug(dept)}`
  return { username, password: `${username}-2026` }
}

function seedUsers() {
  const staff = DEMO_USERS.filter((u) => u.role === 'admin' || u.role === 'head').map((u, i) => ({ ...u, phone: '091100000' + (i + 1) }))
  const trainers = TRAINERS.map((t) => {
    const n = t.id.slice(1)
    return {
      id: t.id, trainerId: t.id, role: 'trainer', name: t.name, email: `trainer${n}@demo.edu`, password: 'demo',
      phone: '09120000' + n.padStart(2, '0'), dept: t.dept, sex: t.sex, employment: t.employment,
      programs: ['p-tvet', ...(EXTRA_PROGRAMS[t.id] || [])],
    }
  })
  return [...staff, ...trainers].map((u) => ({ active: true, createdAt: '2026-09-01', ...u }))
}

function seedEvals(criteria) {
  const ids = (program, type) => criteria.filter((c) => c.program === program && c.type === type).map((c) => c.id)
  const ratings = (program, type, base, shift = 0) =>
    Object.fromEntries(ids(program, type).map((id, i) => [id, Math.max(1, Math.min(5, base + (((i + shift) * 7) % 3) - 1))]))
  const T = 'p-tvet'
  const selfEvals = [
    { id: 'se1', trainerId: 't2', program: T, year: '2026 - 2027', semester: 'I', unitId: 'u3', ratings: ratings(T, 'self', 6), comment: 'Outstanding semester; students were highly engaged.', status: 'approved', headNote: 'Excellent work.', date: '2026-11-20' },
    { id: 'se2', trainerId: 't4', program: T, year: '2026 - 2027', semester: 'I', unitId: 'u5', ratings: ratings(T, 'self', 5), comment: '', status: 'approved', headNote: 'Well done.', date: '2026-11-18' },
    { id: 'se3', trainerId: 't5', program: T, year: '2026 - 2027', semester: 'I', unitId: 'u6', ratings: ratings(T, 'self', 3), comment: 'Need more teaching aids.', status: 'pending', headNote: '', date: '2026-11-22' },
    { id: 'se4', trainerId: 't3', program: 'p-degree', year: '2026 - 2027', semester: 'I', unitId: 'u10', ratings: ratings('p-degree', 'self', 4), comment: '', status: 'approved', headNote: '', date: '2026-11-19' },
  ]
  const studentEvals = [
    ['t2', 'u3', T, 6], ['t3', 'u4', T, 4],
    ['t3', 'u5', T, 5], ['t4', 'u5', T, 4], ['t5', 'u6', T, 2], ['t2', 'u3', T, 6], ['t2', 'u1', T, 6], ['t2', 'u2', T, 6],
    ['t6', 'u1', T, 5], ['t6', 'u2', T, 4], ['t7', 'u3', T, 4], ['t7', 'u1', T, 3],
    ['t8', 'u4', T, 5], ['t8', 'u7', T, 5], ['t9', 'u2', T, 3], ['t9', 'u3', T, 2],
    ['t10', 'u6', T, 4], ['t10', 'u7', T, 4], ['t11', 'u1', T, 5], ['t11', 'u3', T, 4],
    ['t12', 'u5', T, 3], ['t12', 'u4', T, 3], ['t4', 'u4', T, 5], ['t5', 'u7', T, 3],
    ['t3', 'u10', 'p-degree', 5], ['t6', 'u9', 'p-degree', 4], ['t7', 'u8', 'p-degree', 3],
    ['t10', 'u11', 'p-degree', 4], ['t11', 'u9', 'p-degree', 5],
    ['t6', 'u12', 'p-masters', 5], ['t8', 'u13', 'p-masters', 4], ['t11', 'u14', 'p-masters', 4],
  ].map(([trainerId, unitId, program, b], i) => ({
    id: 'sv' + i, trainerId, unitId, program, section: '15-1RHM4', level: 3, year: '2026 - 2027', semester: 'I',
    ratings: ratings(program, 'student', b), comment: i % 2 ? 'Good teaching.' : '', date: '2026-11-2' + (i % 9),
  }))
  const deptEvals = [
    ['t2', T, 6], ['t3', T, 5], ['t4', T, 4], ['t5', T, 3], ['t6', T, 5], ['t7', T, 3], ['t8', T, 5], ['t10', T, 4],
    ['t11', T, 5], ['t12', T, 3], ['t6', 'p-masters', 5], ['t11', 'p-degree', 5],
  ].map(([trainerId, program, b], i) => ({
    id: 'de' + i, trainerId, program, year: '2026 - 2027', semester: 'I', ratings: ratings(program, 'dept', b),
    comment: i % 3 === 0 ? 'Reliable and well prepared.' : '', date: '2026-11-25',
  }))
  // Showcase trainer: Eskadmas Melaku (t1, ICT) is evaluated by 15 TVET and 10 Degree students,
  // by the department head and by himself. The last few student responses are still pending approval.
  const mix = [5, 4, 4, 5, 3, 4, 5, 4, 3, 4, 5, 4, 4, 3, 5]
  const t1Student = (n, program, units, bases, pendingFrom) => Array.from({ length: n }, (_, k) => ({
    id: `sv-t1-${program}-${k}`, trainerId: 't1', unitId: units[k % units.length], program,
    section: program === T ? ['15-1RHM4', '14-1EHA1'][k % 2] : ['DS-2A', 'DS-3B'][k % 2], level: program === T ? 3 : 2,
    year: '2026 - 2027', semester: 'I', ratings: ratings(program, 'student', bases[k % bases.length], k),
    comment: k % 4 === 0 ? 'Clear explanations and very supportive.' : k % 5 === 1 ? 'More practical sessions would help.' : '',
    date: '2026-11-' + String(10 + (k % 15)).padStart(2, '0'), ...(k >= pendingFrom ? { status: 'pending' } : {}),
  }))
  studentEvals.push(...t1Student(15, T, ['u1', 'u2'], mix, 12), ...t1Student(10, 'p-degree', ['u8', 'u9'], [4, 5, 3, 4, 5, 4, 4, 3, 5, 4], 8))
  deptEvals.push(
    { id: 'de-t1-tvet', trainerId: 't1', program: T, year: '2026 - 2027', semester: 'I', ratings: ratings(T, 'dept', 4), comment: 'Reliable, well prepared and punctual.', date: '2026-11-25' },
    { id: 'de-t1-degree', trainerId: 't1', program: 'p-degree', year: '2026 - 2027', semester: 'I', ratings: ratings('p-degree', 'dept', 4, 1), comment: 'Strong subject knowledge.', date: '2026-11-26' },
  )
  selfEvals.push(
    { id: 'se-t1-tvet', trainerId: 't1', program: T, year: '2026 - 2027', semester: 'I', unitId: 'u1', ratings: ratings(T, 'self', 4), comment: 'I will add more lab time next semester.', status: 'pending', headNote: '', date: '2026-11-27' },
    { id: 'se-t1-degree', trainerId: 't1', program: 'p-degree', year: '2026 - 2027', semester: 'I', unitId: 'u8', ratings: ratings('p-degree', 'self', 4, 2), comment: '', status: 'approved', headNote: 'Well done.', date: '2026-11-24' },
  )
  return { selfEvals, studentEvals, deptEvals }
}

function fresh() {
  const criteria = buildSeedCriteria()
  const programs = SEED_PROGRAMS.map((p) => ({ ...p }))
  return {
    ...seedEvals(criteria),
    users: seedUsers(),
    userId: null,
    criteria,
    programs,
    templates: structuredClone(TEMPLATES),
    // One shared student login per program + department, so students can only reach their own department.
    access: programs.flatMap((p) => DEPARTMENTS.map((dept) => ({ id: `a-${p.id}-${deptSlug(dept)}`, program: p.id, dept, ...accessLogin(p, dept), enabled: true }))),
    units: SEED_UNITS.map((u) => ({ ...u })),
    departments: DEPARTMENTS.map((name, i) => ({ id: 'd' + i, name, fields: [...(FIELDS[name] || [])], createdAt: '2026-09-01' })),
  }
}

function load() {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) {
      const st = JSON.parse(raw)
      // Older saves lack templates; newer built-in templates are added without touching the admin's own.
      const have = new Set((st.templates || []).map((t) => t.id))
      // Saves made before the sample trainers got real names are renamed once.
      const demo = new Map(TRAINERS.map((t) => [t.id, t]))
      st.users = st.users.map((u) => (u.role === 'trainer' && demo.has(u.id) && /^Trainer [A-Z][a-z]+$/.test(u.name) ? { ...u, name: demo.get(u.id).name, sex: demo.get(u.id).sex } : u))
      return { ...st, templates: [...(st.templates || []), ...structuredClone(TEMPLATES).filter((t) => !have.has(t.id))] }
    }
  } catch { /* ignore corrupt storage */ }
  return fresh()
}

const EVAL_KEY = { student: 'studentEvals', dept: 'deptEvals', self: 'selfEvals' }
const today = () => new Date().toISOString().slice(0, 10)
const newId = (p) => p + Date.now() + Math.random().toString(36).slice(2, 5)

export function StoreProvider({ children }) {
  const [state, setState] = useState(load)
  useEffect(() => localStorage.setItem(KEY, JSON.stringify(state)), [state])

  const { users, departments, units, programs, criteria, access, templates } = state
  const session = state.userId?.startsWith(STUDENT_PREFIX) ? access.find((a) => a.id === state.userId.slice(STUDENT_PREFIX.length)) : null
  const sessionProgram = session && programs.find((p) => p.id === session.program)
  const user = session
    ? (session.enabled && sessionProgram
      ? { id: state.userId, role: 'student', name: `${sessionProgram.name} · ${session.dept}`, email: '', programId: session.program, programName: sessionProgram.name, dept: session.dept }
      : null)
    : users.find((u) => u.id === state.userId && u.active) ?? null
  const trainers = users.filter((u) => u.role === 'trainer')
  const deptNames = departments.map((d) => d.name)
  const set = (fn) => setState((s) => fn(s))

  const deptNameTaken = (name, exceptId) => departments.some((d) => d.name.toLowerCase() === name.trim().toLowerCase() && d.id !== exceptId)
  const emailTaken = (email, exceptId) => users.some((u) => u.email === email.trim().toLowerCase() && u.id !== exceptId)
  const loginNameTaken = (name, exceptAccessId) => {
    const n = name.trim().toLowerCase()
    return users.some((u) => u.email === n) || access.some((a) => a.username.toLowerCase() === n && a.id !== exceptAccessId)
  }

  // Returns an error string, or '' on success.
  const validateUser = (u, exceptId) => {
    if (emailTaken(u.email, exceptId)) return 'That email address is already registered.'
    if (access.some((a) => a.username.toLowerCase() === u.email.trim().toLowerCase())) return 'That value is already used as a student username.'
    if (u.role === 'head' && u.dept && users.some((x) => x.role === 'head' && x.dept === u.dept && x.id !== exceptId && x.active))
      return `${u.dept} already has an active department head. Deactivate or change them first.`
    return ''
  }

  const validateAccess = (a, exceptId) => {
    if (!a.program || !a.dept) return 'Choose a program and a department.'
    if (access.some((x) => x.program === a.program && x.dept === a.dept && x.id !== exceptId)) return 'This program and department already has a student login.'
    if (!a.username.trim() || a.password.length < 4) return 'Username is required and the password needs at least 4 characters.'
    if (loginNameTaken(a.username, exceptId)) return 'That username is already used by another login or a staff account.'
    return ''
  }

  const api = {
    ...state,
    // Scores use only approved student responses; the raw list (with pending and rejected) is allStudentEvals.
    allStudentEvals: state.studentEvals,
    studentEvals: state.studentEvals.filter(isCounted),
    user,
    trainers,
    deptNames,
    fieldsOf: (name) => departments.find((d) => d.name === name)?.fields ?? [],
    unitTitle: (id) => units.find((u) => u.id === id)?.title ?? 'Removed',
    programName: (id) => programs.find((p) => p.id === id)?.name ?? 'Removed program',
    criteriaOf: (programId, type) => criteria.filter((c) => c.program === programId && c.type === type),
    userOf: (id) => users.find((u) => u.id === id),
    trainerName: (id) => users.find((u) => u.id === id)?.name ?? 'Removed trainer',

    login(name, password) {
      const id = name.trim().toLowerCase()
      // Student logins are shared per program + department; responses stay anonymous.
      const sa = access.find((a) => a.username.toLowerCase() === id && a.password === password)
      if (sa) {
        if (!sa.enabled) return 'Student access for this program and department is currently closed.'
        set((s) => ({ ...s, userId: STUDENT_PREFIX + sa.id }))
        return ''
      }
      const u = users.find((x) => x.email === id && x.password === password)
      if (!u) return 'Incorrect email/username or password.'
      if (!u.active) return 'This account has been deactivated. Contact the administrator.'
      set((s) => ({ ...s, userId: u.id }))
      return ''
    },
    logout: () => set((s) => ({ ...s, userId: null })),

    // --- user management (administrator only) ---
    addUser(u) {
      const err = validateUser(u)
      if (err) return err
      const id = (u.role === 'trainer' ? 't' : 'u') + Date.now()
      const rec = { ...u, id, email: u.email.trim().toLowerCase(), active: true, createdAt: today(), ...(u.role === 'trainer' ? { trainerId: id } : {}) }
      set((s) => ({ ...s, users: [...s.users, rec] }))
      return ''
    },
    updateUser(id, patch) {
      const cur = users.find((u) => u.id === id)
      const next = { ...cur, ...patch, email: (patch.email ?? cur.email).trim().toLowerCase() }
      const err = validateUser(next, id)
      if (err) return err
      set((s) => ({ ...s, users: s.users.map((u) => (u.id === id ? next : u)) }))
      return ''
    },
    // --- department heads (administrator only). A head with no department is "unassigned". ---
    assignHead(deptName, userId) {
      const target = users.find((u) => u.id === userId)
      if (!target || target.role !== 'head') return 'Choose a department head account.'
      if (target.dept && target.dept !== deptName) return `${target.name} already heads ${target.dept}. Remove them from that department first.`
      set((s) => ({
        ...s,
        users: s.users.map((u) => {
          if (u.id === userId) return { ...u, dept: deptName, active: true }
          if (u.role === 'head' && u.dept === deptName) return { ...u, dept: '' }
          return u
        }),
      }))
      return ''
    },
    unassignHead(deptName) {
      set((s) => ({ ...s, users: s.users.map((u) => (u.role === 'head' && u.dept === deptName ? { ...u, dept: '' } : u)) }))
    },
    // Register a brand-new head for a department; any current head becomes unassigned.
    addHeadFor(deptName, data) {
      if (!data.name.trim()) return 'Name is required.'
      const email = data.email.trim().toLowerCase()
      if (!email) return 'Email is required.'
      if (emailTaken(email) || access.some((a) => a.username.toLowerCase() === email)) return 'That email address is already registered.'
      if ((data.password || '').length < 4) return 'The password needs at least 4 characters.'
      const id = 'u' + Date.now()
      const rec = { id, role: 'head', name: data.name.trim(), email, phone: data.phone.trim(), password: data.password, dept: deptName, active: true, createdAt: today() }
      set((s) => ({ ...s, users: [...s.users.map((u) => (u.role === 'head' && u.dept === deptName ? { ...u, dept: '' } : u)), rec] }))
      return ''
    },
    // Self-service: the signed-in staff member edits their own contact details.
    updateProfile(patch) {
      const cur = users.find((u) => u.id === state.userId)
      if (!cur) return 'Not signed in.'
      const next = { ...cur, name: patch.name.trim(), email: patch.email.trim().toLowerCase(), phone: patch.phone.trim() }
      if (!next.name) return 'Name is required.'
      const err = validateUser(next, cur.id)
      if (err) return err
      set((s) => ({ ...s, users: s.users.map((u) => (u.id === cur.id ? next : u)) }))
      return ''
    },
    changePassword(current, next) {
      const cur = users.find((u) => u.id === state.userId)
      if (!cur) return 'Not signed in.'
      if (cur.password !== current) return 'The current password is not correct.'
      if (next.length < 4) return 'The new password needs at least 4 characters.'
      set((s) => ({ ...s, users: s.users.map((u) => (u.id === cur.id ? { ...u, password: next } : u)) }))
      return ''
    },
    setActive(id, active) {
      const cur = users.find((u) => u.id === id)
      if (id === state.userId) return 'You cannot deactivate your own account.'
      if (active && cur.role === 'head') {
        const err = validateUser(cur, id)
        if (err) return err
      }
      set((s) => ({ ...s, users: s.users.map((u) => (u.id === id ? { ...u, active } : u)) }))
      return ''
    },
    deleteUser(id) {
      const cur = users.find((u) => u.id === id)
      if (id === state.userId) return 'You cannot delete your own account.'
      if (cur.role === 'admin' && users.filter((u) => u.role === 'admin').length < 2) return 'At least one administrator is required.'
      if (cur.role === 'trainer' && [...state.selfEvals, ...state.studentEvals, ...state.deptEvals].some((e) => e.trainerId === id))
        return 'This trainer has evaluation records. Deactivate the account instead to keep the history.'
      set((s) => ({ ...s, users: s.users.filter((u) => u.id !== id) }))
      return ''
    },

    // --- departments, fields and units / courses (administrator only) ---
    addDepartment(name, fields) {
      if (!name.trim()) return 'Department name is required.'
      if (deptNameTaken(name)) return 'A department with this name already exists.'
      set((s) => ({ ...s, departments: [...s.departments, { id: 'd' + Date.now(), name: name.trim(), fields, createdAt: today() }] }))
      return ''
    },
    updateDepartment(id, { name, fields }) {
      const cur = departments.find((d) => d.id === id)
      if (!name.trim()) return 'Department name is required.'
      if (deptNameTaken(name, id)) return 'A department with this name already exists.'
      const nn = name.trim()
      set((s) => ({
        ...s,
        departments: s.departments.map((d) => (d.id === id ? { ...d, name: nn, fields } : d)),
        users: s.users.map((u) => (u.dept === cur.name ? { ...u, dept: nn } : u)),
        units: s.units.map((u) => (u.dept === cur.name ? { ...u, dept: nn } : u)),
        access: s.access.map((a) => (a.dept === cur.name ? { ...a, dept: nn } : a)),
      }))
      return ''
    },
    deleteDepartment(id) {
      const cur = departments.find((d) => d.id === id)
      const nu = users.filter((u) => u.dept === cur.name).length
      if (nu) return `${cur.name} still has ${nu} registered user${nu === 1 ? '' : 's'}. Move or delete them first.`
      set((s) => ({
        ...s, departments: s.departments.filter((d) => d.id !== id),
        units: s.units.filter((u) => u.dept !== cur.name), access: s.access.filter((a) => a.dept !== cur.name),
      }))
      return ''
    },
    addUnit(title, dept, programId) {
      if (!title.trim()) return 'Enter a title.'
      if (!programId) return 'Choose the program this belongs to.'
      if (units.some((u) => u.dept === dept && u.program === programId && u.title.toLowerCase() === title.trim().toLowerCase())) return 'This already exists in the department for that program.'
      set((s) => ({ ...s, units: [...s.units, { id: newId('u'), title: title.trim(), dept, program: programId }] }))
      return ''
    },
    deleteUnit(id) {
      if (state.selfEvals.some((e) => e.unitId === id) || state.studentEvals.some((e) => e.unitId === id))
        return 'This is used in evaluation records and cannot be deleted.'
      set((s) => ({ ...s, units: s.units.filter((u) => u.id !== id) }))
      return ''
    },

    // --- programs (administrator only). "start" is '' (blank), a template id, or 'copy:<programId>'. ---
    addProgram({ name, unitLabel, start }) {
      if (!name.trim()) return 'Program name is required.'
      if (programs.some((p) => p.name.toLowerCase() === name.trim().toLowerCase())) return 'A program with this name already exists.'
      const id = newId('p')
      let rows = []
      if (start?.startsWith('copy:')) rows = criteria.filter((c) => c.program === start.slice(5)).map((c, i) => ({ ...c, id: `${id}-${i}`, program: id }))
      else if (start) rows = templateCriteria(templates.find((t) => t.id === start), id)
      set((s) => ({
        ...s,
        programs: [...s.programs, { id, name: name.trim(), unitLabel: unitLabel.trim() || 'Course', levelLabel: 'Level', levels: [1, 2, 3, 4] }],
        criteria: [...s.criteria, ...rows],
      }))
      return ''
    },
    updateProgram(id, { name, unitLabel }) {
      if (!name.trim()) return 'Program name is required.'
      if (programs.some((p) => p.name.toLowerCase() === name.trim().toLowerCase() && p.id !== id)) return 'A program with this name already exists.'
      set((s) => ({ ...s, programs: s.programs.map((p) => (p.id === id ? { ...p, name: name.trim(), unitLabel: unitLabel.trim() || p.unitLabel } : p)) }))
      return ''
    },
    deleteProgram(id) {
      const used = [
        users.some((u) => (u.programs || []).includes(id)) && 'trainers',
        units.some((u) => u.program === id) && 'units/courses',
        [...state.selfEvals, ...state.studentEvals, ...state.deptEvals].some((e) => e.program === id) && 'evaluation records',
      ].filter(Boolean)
      if (used.length) return `Cannot delete: this program still has ${used.join(', ')}.`
      set((s) => ({
        ...s, programs: s.programs.filter((p) => p.id !== id),
        criteria: s.criteria.filter((c) => c.program !== id), access: s.access.filter((a) => a.program !== id),
      }))
      return ''
    },

    // --- student logins: one per program + department (administrator only) ---
    addAccess(a) {
      const err = validateAccess(a)
      if (err) return err
      set((s) => ({ ...s, access: [...s.access, { id: newId('a'), enabled: true, ...a, username: a.username.trim() }] }))
      return ''
    },
    updateAccess(id, patch) {
      const next = { ...access.find((a) => a.id === id), ...patch }
      const err = validateAccess(next, id)
      if (err) return err
      set((s) => ({ ...s, access: s.access.map((a) => (a.id === id ? { ...next, username: next.username.trim() } : a)) }))
      return ''
    },
    setAccessOpen(id, enabled) {
      set((s) => ({ ...s, access: s.access.map((a) => (a.id === id ? { ...a, enabled } : a)) }))
    },
    deleteAccess(id) {
      set((s) => ({ ...s, access: s.access.filter((a) => a.id !== id) }))
    },
    generateAccess() {
      const add = []
      for (const p of programs) for (const d of departments) {
        if (access.some((a) => a.program === p.id && a.dept === d.name)) continue
        const login = accessLogin(p, d.name)
        if (loginNameTaken(login.username) || add.some((x) => x.username === login.username)) continue
        add.push({ id: newId('a'), program: p.id, dept: d.name, enabled: true, ...login })
      }
      if (add.length) set((s) => ({ ...s, access: [...s.access, ...add] }))
      return add.length
    },

    // --- assessment criteria / checklists, per program and evaluation type (administrator only) ---
    addCriterion({ program: pid, type, group, text }) {
      if (!text.trim()) return 'Enter the criterion text.'
      if (criteria.some((c) => c.program === pid && c.type === type && c.text.toLowerCase() === text.trim().toLowerCase())) return 'This criterion already exists.'
      set((s) => ({ ...s, criteria: [...s.criteria, { id: newId('c'), program: pid, type, group: (group || '').trim(), text: text.trim() }] }))
      return ''
    },
    updateCriterion(id, { group, text }) {
      if (!text.trim()) return 'Criterion text cannot be empty.'
      set((s) => ({ ...s, criteria: s.criteria.map((c) => (c.id === id ? { ...c, group: (group || '').trim(), text: text.trim() } : c)) }))
      return ''
    },
    deleteCriterion(id) {
      set((s) => ({ ...s, criteria: s.criteria.filter((c) => c.id !== id) }))
    },
    clearCriteria(pid, type) {
      set((s) => ({ ...s, criteria: s.criteria.filter((c) => !(c.program === pid && c.type === type)) }))
    },
    moveCriterion(id, dir) {
      set((s) => {
        const list = [...s.criteria]
        const i = list.findIndex((c) => c.id === id)
        const sibs = list.map((c, k) => [c, k]).filter(([c]) => c.program === list[i].program && c.type === list[i].type).map(([, k]) => k)
        const j = sibs[sibs.indexOf(i) + dir]
        if (j === undefined) return s
        ;[list[i], list[j]] = [list[j], list[i]]
        return { ...s, criteria: list }
      })
    },
    // Load a built-in template into a program (one type, or all types when type is ''). Existing items are kept.
    applyTemplate(templateId, pid, type) {
      const rows = templateCriteria(templates.find((t) => t.id === templateId), pid).filter((c) => !type || c.type === type)
      const have = new Set(criteria.filter((c) => c.program === pid).map((c) => c.type + '|' + c.text.toLowerCase()))
      const add = rows.filter((c) => !have.has(c.type + '|' + c.text.toLowerCase()))
      if (!add.length) return 'Nothing added: those criteria already exist in this program.'
      set((s) => ({ ...s, criteria: [...s.criteria, ...add] }))
      return ''
    },
    // --- templates (administrator only): reusable checklists that programs are filled from ---
    // from: '' for an empty template, or a program id to snapshot that program's current criteria.
    addTemplate({ name, from }) {
      if (!name.trim()) return 'Template name is required.'
      if (templates.some((t) => t.name.toLowerCase() === name.trim().toLowerCase())) return 'A template with this name already exists.'
      const pick = (type) => criteria.filter((c) => c.program === from && c.type === type).map((c) => [c.group || '', c.text])
      const tpl = { id: newId('tpl'), name: name.trim(), student: from ? pick('student') : [], self: from ? pick('self') : [], dept: from ? pick('dept') : [] }
      set((s) => ({ ...s, templates: [...s.templates, tpl] }))
      return ''
    },
    renameTemplate(id, name) {
      if (!name.trim()) return 'Template name is required.'
      if (templates.some((t) => t.name.toLowerCase() === name.trim().toLowerCase() && t.id !== id)) return 'A template with this name already exists.'
      set((s) => ({ ...s, templates: s.templates.map((t) => (t.id === id ? { ...t, name: name.trim() } : t)) }))
      return ''
    },
    deleteTemplate(id) { set((s) => ({ ...s, templates: s.templates.filter((t) => t.id !== id) })) },
    // Items are [group, text] pairs. action: add {group,text} | update {index,group,text} | remove {index} | move {index,dir}
    editTemplateItems(id, type, action, a) {
      const cur = templates.find((t) => t.id === id)
      const list = [...cur[type]]
      if (action === 'add') {
        if (!a.text.trim()) return 'Write the statement first.'
        if (list.some(([, t]) => t.toLowerCase() === a.text.trim().toLowerCase())) return 'This statement is already in the template.'
        list.push([a.group.trim(), a.text.trim()])
      } else if (action === 'update') {
        if (!a.text.trim()) return 'The statement cannot be empty.'
        list[a.index] = [a.group.trim(), a.text.trim()]
      } else if (action === 'remove') list.splice(a.index, 1)
      else if (action === 'move') {
        const j = a.index + a.dir
        if (j < 0 || j >= list.length) return ''
        ;[list[a.index], list[j]] = [list[j], list[a.index]]
      }
      set((s) => ({ ...s, templates: s.templates.map((t) => (t.id === id ? { ...t, [type]: list } : t)) }))
      return ''
    },
    // Copy another program's criteria (one type, or all when type is '').
    copyCriteria(fromProgram, toProgram, type) {
      const have = new Set(criteria.filter((c) => c.program === toProgram).map((c) => c.type + '|' + c.text.toLowerCase()))
      const add = criteria
        .filter((c) => c.program === fromProgram && (!type || c.type === type) && !have.has(c.type + '|' + c.text.toLowerCase()))
        .map((c) => ({ ...c, id: newId('c'), program: toProgram }))
      if (!add.length) return 'Nothing copied: every criterion already exists in the target program.'
      set((s) => ({ ...s, criteria: [...s.criteria, ...add] }))
      return ''
    },

    // --- evaluations ---
    // These return an error string (or '') so a trainer or head cannot submit the same evaluation twice.
    addSelfEval(e) {
      if (state.selfEvals.some((x) => x.trainerId === e.trainerId && x.program === e.program && x.unitId === e.unitId && x.year === e.year && x.semester === e.semester && x.status !== 'rejected'))
        return 'You already submitted a self-evaluation for this course and period. See My submissions.'
      set((s) => ({ ...s, selfEvals: [{ ...e, id: 'se' + Date.now(), status: 'pending', headNote: '', date: today() }, ...s.selfEvals] }))
      return ''
    },
    addStudentEval(e) {
      // Anonymous: no user id is stored with a student response.
      set((s) => ({ ...s, studentEvals: [{ ...e, id: 'sv' + Date.now() + Math.random().toString(36).slice(2, 6), date: today(), status: 'pending' }, ...s.studentEvals] }))
    },
    addDeptEval(e) {
      if (state.deptEvals.some((x) => x.trainerId === e.trainerId && x.program === e.program && x.year === e.year && x.semester === e.semester))
        return 'This trainer already has a department evaluation for that program and period. Ask an administrator to edit it.'
      set((s) => ({ ...s, deptEvals: [{ ...e, id: 'de' + Date.now(), date: today() }, ...s.deptEvals] }))
      return ''
    },
    // Administrator corrections. kind: 'student' | 'dept' | 'self'.
    updateEvaluation(kind, id, patch) {
      const key = EVAL_KEY[kind]
      set((s) => ({ ...s, [key]: s[key].map((e) => (e.id === id ? { ...e, ...patch } : e)) }))
    },
    deleteEvaluation(kind, id) {
      const key = EVAL_KEY[kind]
      set((s) => ({ ...s, [key]: s[key].filter((e) => e.id !== id) }))
    },
    review(id, status, headNote) {
      set((s) => ({ ...s, selfEvals: s.selfEvals.map((e) => (e.id === id ? { ...e, status, headNote } : e)) }))
    },
    reset() {
      localStorage.removeItem(KEY)
      setState(fresh())
    },
  }
  return <Ctx.Provider value={api}>{children}</Ctx.Provider>
}

