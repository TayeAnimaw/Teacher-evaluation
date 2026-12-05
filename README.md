# Teacher-evaluation

A web portal for evaluating trainers and lecturers across programs (TVET, Degree, Masters and any program the administrator adds).

This is a **UI prototype**: there is no backend. Data is kept in the browser's `localStorage` and seeded with sample records.

## Roles

| Role | What they can do |
|---|---|
| Administrator | Registers trainers, department heads and admins. Manages departments, programs, student logins and the assessment criteria. Sees all dashboards, Top 10 and submissions. |
| Department head | Reviews and approves trainer self-evaluations, evaluates trainers of the department, sees the department dashboard and Top 10. |
| Trainer | Completes a self-evaluation, tracks approval, and sees results from students, the department and self, with an overall total. |
| Student | Signs in with the shared login for their program and department and evaluates trainers anonymously. Cannot see other departments. |

Only administrators register users. Students have no personal accounts.

## Assessment criteria

Each program has its own checklists for three evaluations: student evaluation, trainer self-assessment and department evaluation. The administrator can load a built-in template, copy from another program, or write criteria from scratch, then add, edit, reorder and remove items.

The overall trainer score is a weighted average: students 50%, department 30%, self 20% (see `WEIGHTS` in `src/data.js`).

## Run

```bash
npm install
npm run dev
```

Open http://localhost:5173/login. Demo accounts are listed in `DEMO_CREDENTIALS.md`.

```bash
npm run build   # production build
npm run lint
```

## Notes

- Passwords are stored in plain text in `localStorage` because this is a mock. A real backend must hash them.
- A host that serves the built app must send every path to `index.html` (routes such as `/login`, `/dashboard`).
