# HRM — Human Resources Management SaaS

> React 19 · TypeScript · Supabase · Vite · Tailwind CSS

Multi-tenant HR platform: Super Admin → Admin (institution) → Employee. Identity in Supabase; operational data in each admin's Google Workspace (Phases 2–4).

## Quick start

```bash
npm install
cp .env.example .env.local
# Add your NEW HRM Supabase URL + keys to .env.local
npm run dev
```

### Database setup

1. Create a **new** Supabase project for HRM (do not reuse the Trava Driving Instructor project).
2. Run [`supabase/migrations/001_hrm_identity.sql`](supabase/migrations/001_hrm_identity.sql) in the Supabase SQL editor.
3. Create a Super Admin user in Supabase Auth, then run:
   ```sql
   UPDATE public.profiles SET role = 'super_admin' WHERE id = '<your-user-uuid>';
   ```
4. Enable Google OAuth in Supabase if using Google sign-in.

### Phase 1 (current)

- Role-based auth: `super_admin`, `admin`, `employee`
- Admin registration (status `Passed` until Super Admin sets `Active`)
- Super Admin: institution list, status control, employee limit
- Admin: employee registry with limit enforcement
- Employee: login-only, change password in Profile
- Pending-approval gate for inactive admins/employees

See [`HRM_BUILD_PROMPT.md`](HRM_BUILD_PROMPT.md) for the full specification and phased plan.

## Scripts

| Command | Description |
|---|---|
| `npm run dev` | Dev server on port 5173 |
| `npm run build` | Production build |
| `npm run preview` | Preview production build |

## Branch

HRM development is on the `hrm` branch.
