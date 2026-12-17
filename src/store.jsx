import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { isCounted } from './data'
import { api, getToken, setToken } from './api'

// Data now lives in the Laravel API (evaluations-backend). The store keeps the same functions the
// screens already use: each one validates locally and returns an error string ('' on success),
// applies the change at once, then saves it to the API and reloads the server's data. If the
// server refuses a change, its message is shown in a banner and the server's data is restored.

const Ctx = createContext(null)
export const useStore = () => useContext(Ctx)

const EMPTY = {
  me: null, users: [], departments: [], sections: [], units: [], programs: [], criteria: [], templates: [], access: [],
  studentEvals: [], deptEvals: [], selfEvals: [],
}

const deptSlug = (name) => {
  const w = name.trim().split(/\s+/).filter((x) => x.toLowerCase() !== 'and')
  return (w.length > 1 ? w.map((x) => x[0]).join('') : w[0]).toLowerCase()
}
const accessLogin = (program, dept) => {
  const username = `${program.name.toLowerCase().replace(/\s+/g, '')}-${deptSlug(dept)}`
  return { username, password: `${username}-${new Date().getFullYear()}` }
}

const EVAL_KEY = { student: 'studentEvals', dept: 'deptEvals', self: 'selfEvals' }
const today = () => new Date().toISOString().slice(0, 10)
const newId = (p) => p + Date.now() + Math.random().toString(36).slice(2, 5)

export function StoreProvider({ children }) {
  const [state, setState] = useState(EMPTY)
  const [loading, setLoading] = useState(!!getToken())
  const [notice, setNotice] = useState('')

  const refresh = useCallback(() =>
    api.get('/bootstrap')
      .then((d) => setState({ ...EMPTY, ...d, me: d.user }))
      .catch((e) => {
        if (e.status === 401 || e.status === 403) { setToken(null); setState(EMPTY) }
        if (e.status !== 401) setNotice(e.message)
      }), [])

  useEffect(() => {
    if (getToken()) refresh().finally(() => setLoading(false))
  }, [refresh])

  // Save to the server, then reload. Server errors show in the banner.
  const sync = (call) => {
    if (import.meta.env.DEV) window.__pending = (window.__pending || 0) + 1
    call().then(refresh).catch((e) => { setNotice(e.message); if (import.meta.env.DEV) window.__lastError = e.message; return refresh() })
      .finally(() => { if (import.meta.env.DEV) window.__pending -= 1 })
  }
  // Run a local validation + optimistic update; when it passes, save to the server.
  const commit = (err, call) => {
    if (!err) sync(call)
    return err
  }

  const { users, departments, sections, units, programs, criteria, access, templates } = state
  const me = state.me
  const user = !me ? null : me.role === 'student' ? me : (users.find((u) => u.id === me.id) ?? me)
  const trainers = users.filter((u) => u.role === 'trainer')
  const deptNames = departments.map((d) => d.name)
  const deptId = (name) => departments.find((d) => d.name === name)?.id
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

  const store = {
    ...state,
    // Scores use only approved student responses; the raw list (with pending and rejected) is allStudentEvals.
    allStudentEvals: state.studentEvals,
    studentEvals: state.studentEvals.filter(isCounted),
    user,
    trainers,
    deptNames,
    loading,
    fieldsOf: (name) => departments.find((d) => d.name === name)?.fields ?? [],
    unitTitle: (id) => units.find((u) => u.id === id)?.title ?? (id ? 'Removed' : '—'),
    programName: (id) => programs.find((p) => p.id === id)?.name ?? 'Removed program',
    criteriaOf: (programId, type) => criteria.filter((c) => c.program === programId && c.type === type),
    userOf: (id) => users.find((u) => u.id === id),
    trainerName: (id) => users.find((u) => u.id === id)?.name ?? 'Removed instructor',

    // Async: resolves to '' on success or an error message.
    async login(name, password) {
      try {
        const r = await api.post('/login', { login: name.trim(), password })
        setToken(r.token)
        await refresh()
        return ''
      } catch (e) {
        return e.message
      }
    },
    logout() {
      api.post('/logout').catch(() => {})
      setToken(null)
      setState(EMPTY)
    },

    // --- user management (administrator only) ---
    addUser(u) {
      const err = validateUser(u)
      if (!err) {
        const rec = { ...u, id: newId(u.role === 'trainer' ? 't' : 'u'), email: u.email.trim().toLowerCase(), active: true, createdAt: today() }
        set((s) => ({ ...s, users: [...s.users, rec] }))
      }
      return commit(err, () => api.post('/users', u))
    },
    updateUser(id, patch) {
      const cur = users.find((u) => u.id === id)
      const next = { ...cur, ...patch, email: (patch.email ?? cur.email).trim().toLowerCase() }
      const err = validateUser(next, id)
      if (!err) set((s) => ({ ...s, users: s.users.map((u) => (u.id === id ? next : u)) }))
      return commit(err, () => api.put(`/users/${id}`, next))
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
      return commit('', () => api.put(`/departments/${deptId(deptName)}/head`, { userId }))
    },
    unassignHead(deptName) {
      set((s) => ({ ...s, users: s.users.map((u) => (u.role === 'head' && u.dept === deptName ? { ...u, dept: '' } : u)) }))
      sync(() => api.del(`/departments/${deptId(deptName)}/head`))
    },
    // Register a brand-new head for a department; any current head becomes unassigned.
    addHeadFor(deptName, data) {
      if (!data.name.trim()) return 'Name is required.'
      const email = data.email.trim().toLowerCase()
      if (!email) return 'Email is required.'
      if (emailTaken(email) || access.some((a) => a.username.toLowerCase() === email)) return 'That email address is already registered.'
      if ((data.password || '').length < 4) return 'The password needs at least 4 characters.'
      const rec = { id: newId('u'), role: 'head', name: data.name.trim(), email, phone: data.phone.trim(), dept: deptName, active: true, createdAt: today() }
      set((s) => ({ ...s, users: [...s.users.map((u) => (u.role === 'head' && u.dept === deptName ? { ...u, dept: '' } : u)), rec] }))
      return commit('', () => api.post(`/departments/${deptId(deptName)}/head`, { ...data, email }))
    },
    // Self-service: the signed-in staff member edits their own contact details.
    updateProfile(patch) {
      const cur = users.find((u) => u.id === me?.id)
      if (!cur) return 'Not signed in.'
      const next = { ...cur, name: patch.name.trim(), email: patch.email.trim().toLowerCase(), phone: patch.phone.trim() }
      if (!next.name) return 'Name is required.'
      const err = validateUser(next, cur.id)
      if (!err) set((s) => ({ ...s, users: s.users.map((u) => (u.id === cur.id ? next : u)) }))
      return commit(err, () => api.put('/me', { name: next.name, email: next.email, phone: next.phone }))
    },
    // Async: only the server can check the current password.
    async changePassword(current, next) {
      if (next.length < 4) return 'The new password needs at least 4 characters.'
      try {
        await api.put('/me/password', { current, password: next })
        return ''
      } catch (e) {
        return e.message
      }
    },
    setActive(id, active) {
      const cur = users.find((u) => u.id === id)
      if (id === me?.id) return 'You cannot deactivate your own account.'
      if (active && cur.role === 'head') {
        const err = validateUser(cur, id)
        if (err) return err
      }
      set((s) => ({ ...s, users: s.users.map((u) => (u.id === id ? { ...u, active } : u)) }))
      return commit('', () => api.patch(`/users/${id}/active`, { active }))
    },
    deleteUser(id) {
      const cur = users.find((u) => u.id === id)
      if (id === me?.id) return 'You cannot delete your own account.'
      if (cur.role === 'admin' && users.filter((u) => u.role === 'admin').length < 2) return 'At least one administrator is required.'
      // A trainer's evaluations are deleted with the account.
      const keep = (e) => e.trainerId !== id
      set((s) => ({ ...s, users: s.users.filter((u) => u.id !== id), selfEvals: s.selfEvals.filter(keep), studentEvals: s.studentEvals.filter(keep), deptEvals: s.deptEvals.filter(keep) }))
      return commit('', () => api.del(`/users/${id}`))
    },

    // --- departments, fields and units / courses (administrator only) ---
    // progIds: the programs this department offers; a student login is created for each.
    addDepartment(name, fields, progIds = []) {
      if (!name.trim()) return 'Department name is required.'
      if (deptNameTaken(name)) return 'A department with this name already exists.'
      const dn = name.trim()
      const logins = programs.filter((p) => progIds.includes(p.id)).map((p) => ({ id: newId('a'), program: p.id, dept: dn, enabled: true, ...accessLogin(p, dn) }))
        .filter((l) => !loginNameTaken(l.username))
      set((s) => ({ ...s, departments: [...s.departments, { id: newId('d'), name: dn, fields, createdAt: today() }], access: [...s.access, ...logins] }))
      return commit('', () => api.post('/departments', { name: dn, fields, programs: progIds }))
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
      return commit('', () => api.put(`/departments/${id}`, { name: nn, fields }))
    },
    deleteDepartment(id) {
      const cur = departments.find((d) => d.id === id)
      if (me?.dept && me.dept === cur.name) return 'You cannot delete the department of your own account.'
      // Everything in the department goes: its users (and their evaluations), units and student logins.
      const gone = new Set(users.filter((u) => u.dept === cur.name).map((u) => u.id))
      const keep = (e) => !gone.has(e.trainerId)
      set((s) => ({
        ...s, departments: s.departments.filter((d) => d.id !== id), users: s.users.filter((u) => !gone.has(u.id)),
        selfEvals: s.selfEvals.filter(keep), studentEvals: s.studentEvals.filter(keep), deptEvals: s.deptEvals.filter(keep),
        units: s.units.filter((u) => u.dept !== cur.name), access: s.access.filter((a) => a.dept !== cur.name),
      }))
      return commit('', () => api.del(`/departments/${id}`))
    },
    addUnit(title, dept, programId) {
      if (!title.trim()) return 'Enter a title.'
      if (!programId) return 'Choose the program this belongs to.'
      // programId 'all' adds the same unit / course to every program that does not have it yet.
      const ids = (programId === 'all' ? programs.map((p) => p.id) : [programId])
        .filter((pid) => !units.some((u) => u.dept === dept && u.program === pid && u.title.toLowerCase() === title.trim().toLowerCase()))
      if (!ids.length) return programId === 'all' ? 'This already exists in the department for every program.' : 'This already exists in the department for that program.'
      set((s) => ({ ...s, units: [...s.units, ...ids.map((pid) => ({ id: newId('u'), title: title.trim(), dept, program: pid }))] }))
      return commit('', () => Promise.all(ids.map((pid) => api.post('/units', { title: title.trim(), dept, program: pid }))))
    },
    deleteUnit(id) {
      // Evaluations that named this unit are kept without a unit.
      const unlink = (e) => (e.unitId === id ? { ...e, unitId: null } : e)
      set((s) => ({ ...s, units: s.units.filter((u) => u.id !== id), selfEvals: s.selfEvals.map(unlink), studentEvals: s.studentEvals.map(unlink) }))
      return commit('', () => api.del(`/units/${id}`))
    },

    // --- class sections (administrator only) ---
    addSection(name) {
      const n = name.trim()
      if (!n) return 'Enter a section name.'
      if (sections.some((x) => x.name.toLowerCase() === n.toLowerCase())) return 'A section with this name already exists.'
      set((s) => ({ ...s, sections: [...s.sections, { id: newId('s'), name: n }] }))
      return commit('', () => api.post('/sections', { name: n }))
    },
    updateSection(id, name) {
      const n = name.trim()
      const cur = sections.find((x) => x.id === id)
      if (!n) return 'Enter a section name.'
      if (sections.some((x) => x.id !== id && x.name.toLowerCase() === n.toLowerCase())) return 'A section with this name already exists.'
      // Past student evaluations show the new name.
      const rename = (e) => (e.section === cur.name ? { ...e, section: n } : e)
      set((s) => ({ ...s, sections: s.sections.map((x) => (x.id === id ? { ...x, name: n } : x)), studentEvals: s.studentEvals.map(rename) }))
      return commit('', () => api.put(`/sections/${id}`, { name: n }))
    },
    deleteSection(id) {
      // Evaluations already submitted keep the section name they were sent with.
      set((s) => ({ ...s, sections: s.sections.filter((x) => x.id !== id) }))
      return commit('', () => api.del(`/sections/${id}`))
    },

    // Programs are fixed (TVET, Degree, Masters) and come from the server; they are not edited here.

    // --- student logins: one per program + department (administrator only) ---
    addAccess(a) {
      // program 'all': one login per program for this department, with the standard usernames.
      if (a.program === 'all') {
        if (!a.dept) return 'Choose a department.'
        const add = programs.filter((p) => !access.some((x) => x.program === p.id && x.dept === a.dept))
          .map((p) => ({ id: newId('a'), program: p.id, dept: a.dept, enabled: true, ...accessLogin(p, a.dept) }))
          .filter((l) => !loginNameTaken(l.username))
        if (!add.length) return `${a.dept} already has a login for every program.`
        set((s) => ({ ...s, access: [...s.access, ...add] }))
        return commit('', () => Promise.all(add.map(({ program, dept, username, password }) => api.post('/student-access', { program, dept, username, password }))))
      }
      const err = validateAccess(a)
      if (!err) set((s) => ({ ...s, access: [...s.access, { id: newId('a'), enabled: true, ...a, username: a.username.trim() }] }))
      return commit(err, () => api.post('/student-access', { ...a, username: a.username.trim() }))
    },
    updateAccess(id, patch) {
      const next = { ...access.find((a) => a.id === id), ...patch }
      const err = validateAccess(next, id)
      if (!err) set((s) => ({ ...s, access: s.access.map((a) => (a.id === id ? { ...next, username: next.username.trim() } : a)) }))
      return commit(err, () => api.put(`/student-access/${id}`, { ...next, username: next.username.trim() }))
    },
    setAccessOpen(id, enabled) {
      set((s) => ({ ...s, access: s.access.map((a) => (a.id === id ? { ...a, enabled } : a)) }))
      sync(() => api.patch(`/student-access/${id}/open`, { enabled }))
    },
    deleteAccess(id) {
      set((s) => ({ ...s, access: s.access.filter((a) => a.id !== id) }))
      sync(() => api.del(`/student-access/${id}`))
    },
    generateAccess() {
      const add = []
      for (const p of programs) for (const d of departments) {
        if (access.some((a) => a.program === p.id && a.dept === d.name)) continue
        const login = accessLogin(p, d.name)
        if (loginNameTaken(login.username) || add.some((x) => x.username === login.username)) continue
        add.push({ id: newId('a'), program: p.id, dept: d.name, enabled: true, ...login })
      }
      if (add.length) {
        set((s) => ({ ...s, access: [...s.access, ...add] }))
        sync(() => api.post('/student-access/generate'))
      }
      return add.length
    },

    // --- assessment criteria / checklists, per program and evaluation type (administrator only) ---
    addCriterion({ program: pid, type, group, text }) {
      if (!text.trim()) return 'Enter the criterion text.'
      if (criteria.some((c) => c.program === pid && c.type === type && c.text.toLowerCase() === text.trim().toLowerCase())) return 'This criterion already exists.'
      set((s) => ({ ...s, criteria: [...s.criteria, { id: newId('c'), program: pid, type, group: (group || '').trim(), text: text.trim() }] }))
      return commit('', () => api.post('/criteria', { program: pid, type, group: (group || '').trim(), text: text.trim() }))
    },
    updateCriterion(id, { group, text }) {
      if (!text.trim()) return 'Criterion text cannot be empty.'
      set((s) => ({ ...s, criteria: s.criteria.map((c) => (c.id === id ? { ...c, group: (group || '').trim(), text: text.trim() } : c)) }))
      return commit('', () => api.put(`/criteria/${id}`, { group: (group || '').trim(), text: text.trim() }))
    },
    deleteCriterion(id) {
      set((s) => ({ ...s, criteria: s.criteria.filter((c) => c.id !== id) }))
      sync(() => api.del(`/criteria/${id}`))
    },
    clearCriteria(pid, type) {
      set((s) => ({ ...s, criteria: s.criteria.filter((c) => !(c.program === pid && c.type === type)) }))
      sync(() => api.post('/criteria/clear', { program: pid, type }))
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
      sync(() => api.post(`/criteria/${id}/move`, { dir }))
    },
    // Load a template into a program (one type, or all types when type is ''). Existing items are kept.
    applyTemplate(templateId, pid, type) {
      const tpl = templates.find((t) => t.id === templateId)
      const have = new Set(criteria.filter((c) => c.program === pid).map((c) => c.type + '|' + c.text.toLowerCase()))
      const fresh = tpl && ['student', 'self', 'dept'].some((t) => (!type || t === type) && tpl[t].some(([, text]) => !have.has(t + '|' + text.toLowerCase())))
      if (!fresh) return 'Nothing added: those criteria already exist in this program.'
      return commit('', () => api.post('/criteria/apply-template', { template: templateId, program: pid, type: type || null }))
    },
    // --- templates (administrator only): reusable checklists that programs are filled from ---
    addTemplate({ name, from }) {
      if (!name.trim()) return 'Template name is required.'
      if (templates.some((t) => t.name.toLowerCase() === name.trim().toLowerCase())) return 'A template with this name already exists.'
      set((s) => ({ ...s, templates: [...s.templates, { id: newId('tpl'), name: name.trim(), student: [], self: [], dept: [] }] }))
      return commit('', () => api.post('/templates', { name: name.trim(), from: from || null }))
    },
    renameTemplate(id, name) {
      if (!name.trim()) return 'Template name is required.'
      if (templates.some((t) => t.name.toLowerCase() === name.trim().toLowerCase() && t.id !== id)) return 'A template with this name already exists.'
      set((s) => ({ ...s, templates: s.templates.map((t) => (t.id === id ? { ...t, name: name.trim() } : t)) }))
      return commit('', () => api.put(`/templates/${id}`, { name: name.trim() }))
    },
    deleteTemplate(id) {
      set((s) => ({ ...s, templates: s.templates.filter((t) => t.id !== id) }))
      sync(() => api.del(`/templates/${id}`))
    },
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
      return commit('', () => api.post(`/templates/${id}/items`, { type, action, ...a }))
    },
    // Copy another program's criteria (one type, or all when type is '').
    copyCriteria(fromProgram, toProgram, type) {
      const have = new Set(criteria.filter((c) => c.program === toProgram).map((c) => c.type + '|' + c.text.toLowerCase()))
      const add = criteria.filter((c) => c.program === fromProgram && (!type || c.type === type) && !have.has(c.type + '|' + c.text.toLowerCase()))
      if (!add.length) return 'Nothing copied: every criterion already exists in the target program.'
      return commit('', () => api.post('/criteria/copy', { from: fromProgram, to: toProgram, type: type || null }))
    },

    // --- evaluations ---
    // These return an error string (or '') so a trainer or head cannot submit the same evaluation twice.
    addSelfEval(e) {
      if (state.selfEvals.some((x) => x.trainerId === e.trainerId && x.program === e.program && x.unitId === e.unitId && x.year === e.year && x.semester === e.semester && x.status !== 'rejected'))
        return 'You already submitted a self-evaluation for this course and period. See My submissions.'
      set((s) => ({ ...s, selfEvals: [{ ...e, id: newId('se'), status: 'pending', headNote: '', date: today() }, ...s.selfEvals] }))
      return commit('', () => api.post('/evaluations/self', e))
    },
    addStudentEval(e) {
      // Anonymous: no user id is stored with a student response.
      sync(() => api.post('/evaluations/student', e))
    },
    addDeptEval(e) {
      if (state.deptEvals.some((x) => x.trainerId === e.trainerId && x.program === e.program && x.year === e.year && x.semester === e.semester))
        return 'This instructor already has a department evaluation for that program and period. Ask an administrator to edit it.'
      set((s) => ({ ...s, deptEvals: [{ ...e, id: newId('de'), date: today() }, ...s.deptEvals] }))
      return commit('', () => api.post('/evaluations/dept', e))
    },
    // Approve / reject (patch is { status }) or administrator corrections. kind: 'student' | 'dept' | 'self'.
    updateEvaluation(kind, id, patch) {
      const key = EVAL_KEY[kind]
      set((s) => ({ ...s, [key]: s[key].map((e) => (e.id === id ? { ...e, ...patch } : e)) }))
      const onlyStatus = Object.keys(patch).length === 1 && 'status' in patch
      sync(() => (onlyStatus ? api.patch(`/evaluations/${kind}/${id}/status`, patch) : api.put(`/evaluations/${kind}/${id}`, patch)))
    },
    deleteEvaluation(kind, id) {
      const key = EVAL_KEY[kind]
      set((s) => ({ ...s, [key]: s[key].filter((e) => e.id !== id) }))
      sync(() => api.del(`/evaluations/${kind}/${id}`))
    },
    review(id, status, headNote) {
      set((s) => ({ ...s, selfEvals: s.selfEvals.map((e) => (e.id === id ? { ...e, status, headNote } : e)) }))
      sync(() => api.patch(`/evaluations/self/${id}/status`, { status, headNote }))
    },
  }

  // Development only: lets automated tests call the store directly. Not included in production builds.
  useEffect(() => { if (import.meta.env.DEV) window.__store = store })

  return (
    <Ctx.Provider value={store}>
      {loading ? <div style={{ display: 'grid', placeItems: 'center', minHeight: '100vh', color: '#64748b' }}>Loading…</div> : children}
      {notice && (
        <div role="alert" style={{ position: 'fixed', left: '50%', bottom: 24, transform: 'translateX(-50%)', zIndex: 9999, maxWidth: 560, background: '#b91c1c', color: '#fff', padding: '12px 16px', borderRadius: 10, boxShadow: '0 8px 24px rgba(0,0,0,.2)', display: 'flex', gap: 12, alignItems: 'center' }}>
          <span>{notice}</span>
          <button onClick={() => setNotice('')} aria-label="Dismiss" style={{ background: 'transparent', border: 0, color: '#fff', fontSize: 18, cursor: 'pointer' }}>×</button>
        </div>
      )}
    </Ctx.Provider>
  )
}
