# Teacher-evaluation

A web portal for evaluating trainers and lecturers across three programs: TVET, Degree and Masters. A trainer can teach one, two or all three.

Data is stored by the Laravel API in [`../evaluations-backend`](../evaluations-backend). The browser only keeps the sign-in token. The backend's README lists every endpoint.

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

Start the backend first (it needs PHP 8.3 or newer; on this machine use `C:\php84\php.exe`):

```powershell
cd ..\evaluations-backend
C:\php84\php.exe artisan migrate:fresh --seed   # first time: creates one administrator (see the backend .env)
C:\php84\php.exe artisan serve --port=8001      # http://localhost:8001
```

Then the frontend:

```bash
npm install
npm run dev
```

Open http://localhost:5173/login and sign in with the administrator from the backend `.env` (`ADMIN_EMAIL` / `ADMIN_PASSWORD`). For the sample accounts in `DEMO_CREDENTIALS.md`, seed with `--seeder="Tests\Support\DemoSeeder"` instead.

The API address defaults to `http://localhost:8001/api`. To change it, copy `.env.example` to `.env.local` and set `VITE_API_URL`. A production build must point `VITE_API_URL` at the deployed API, and that API's `FRONTEND_URL` must list the site's address (CORS).

```bash
npm run build   # production build
npm run lint
```

## Notes

- Staff passwords are hashed on the server. Student logins are stored encrypted, because the administrator needs to read them to hand them out.
- Every change is saved to the API. If the server refuses one, a red banner shows the reason and the page reloads the server's data.
- A host that serves the built app must send every path to `index.html` (routes such as `/login`, `/dashboard`).
