# HRM — Build Prompt & Specification

> **This is an executable build prompt.** Hand this entire file to a coding agent (or follow it yourself) to build the HRM SaaS from scratch. It is self-contained: it describes the product, roles, auth, data architecture, schemas, feature modules, UI, project structure, phased plan, and the employee mobile app.
>
> **Before building:** paste the new Supabase project URL + keys and the Google Cloud OAuth credentials into the placeholders in [Section 14](#14--environment--secrets-checklist). Until then, do not hardcode any secrets.

---

## 0. How to use this prompt

You are an expert full-stack engineer. Build **HRM**, a multi-tenant HR-management SaaS, exactly as specified below. Work in phases ([Section 12](#12--phased-delivery-plan)). After each phase, stop and report what was built, what is testable, and what is needed next. Do not invent features outside this spec without flagging them as "roadmap". Prefer small, reviewable commits.

Hard rules:
- Supabase stores **identity only** (auth, roles, profiles, institution metadata, admin lifecycle status, encrypted Google credentials, employee identity records). Nothing else.
- All **operational HR data** (attendance, work summaries, leave, payroll, expenses) lives in **each Admin's own Google account** (Google Sheets/Drive/Docs/Gmail), accessed via that admin's stored OAuth tokens.
- Enforce least privilege everywhere: Row Level Security (RLS) in Supabase, role checks in the app, and per-tenant Google data isolation.
- Never expose service-role keys, Google client secrets, or refresh tokens to the browser. Token-using Google calls happen server-side (Supabase Edge Functions or a serverless backend).

---

## 1. Product summary & naming

- **Product name:** HRM
- **One-line purpose:** A SaaS HR platform where institutions (companies/branches) manage employees, attendance, leave, payroll, expenses, and daily work reports — with each institution's operational data stored in its own Google Workspace.
- **Inspiration:** PiHR-style HRM, built on the proven foundation/UX of the existing "Trava" Driving Instructor SaaS in this repo.
- **Primary users (3 roles):**
  - **Super Admin** — platform owner; onboards/approves institutions and manages their Google credentials.
  - **Admin** — institution head (MD/Owner/CEO); manages their employees and all HR operations.
  - **Employee** — staff member under an Admin; self-service for attendance, work summary, and leave only.

---

## 2. Tech stack & non-negotiables

| Layer | Technology |
|---|---|
| Frontend | React 19 + TypeScript |
| Build tool | Vite 7 (single-file build via `vite-plugin-singlefile` optional) |
| Styling | Tailwind CSS 4 (reuse Trava design tokens) |
| Routing | React Router 7 |
| Identity / Auth | Supabase Auth (email/password + Google OAuth) |
| Identity DB | Supabase Postgres (RLS on every table) |
| Server logic | Supabase Edge Functions (Deno) for all Google API calls, email, token refresh, and payroll/PDF generation |
| Operational data | Google Sheets API, Google Drive API, Google Docs API, Gmail API, (optional) Google Forms |
| Mobile (final phase) | Flutter (Android + iOS), employee-only |
| Deployment | Vercel (web SPA) + Supabase (DB + Edge Functions) |

Non-negotiables:
- TypeScript strict mode; avoid `any`.
- Every new Supabase table gets RLS policies in the same migration.
- All secrets via environment variables; nothing hardcoded.
- Google API calls only from server side (Edge Functions); the browser never holds Google refresh tokens or client secrets.
- Responsive, accessible UI.

Google Cloud setup required (document in README):
- One Google Cloud project for the OAuth app (HRM).
- OAuth consent screen configured; scopes requested:
  - `https://www.googleapis.com/auth/spreadsheets`
  - `https://www.googleapis.com/auth/drive` (or `drive.file` if scope minimization is preferred)
  - `https://www.googleapis.com/auth/documents`
  - `https://www.googleapis.com/auth/gmail.send`
  - `openid email profile`
- Enabled APIs: Sheets, Drive, Docs, Gmail (Forms optional).
- OAuth client (Web) with redirect URIs for local + production.

---

## 3. Roles & permission matrix

### Super Admin
- Full platform access; can create and manage Admin accounts.
- **Access all Admins** across the platform: view and manage every institution, admin profile, status, employee limit, and Google credentials.
- Approve/manage institution lifecycle status: `Registered` → `Active` / `Passed` / `Cancelled`.
- On status change, an **email notification is sent to the affected Admin** (see [Section 8](#8--email-notifications)).
- Store/manage each Admin's Google credentials: API key, Gmail API access, Google Sheets, Google Docs, Google Drive connection.
- Add/edit Admin image + institution logo, and admin profile info: full name, address, institute name, institute type, total employees, contact info (phone, email).
- **Set and increase/decrease each Admin's employee limit** (`employee_limit` on `institutions`); changes take effect immediately and are logged in `employee_limit_history`.

### Admin (institution head)
- Login via Google OAuth **or** email/ID + password.
- Manage own profile like Trava's `Profile`: tabs **Account**, **Personal Details**, **Social links**, **Change password**.
  - **Account tab:** profile image and institution logo are **read-only** (only Super Admin can change them). All other account fields editable as in Trava.
- Self sign-up (status `Passed`) via Google; can only log in once Super Admin sets status `Active`.
- **Access all Employees** within their own institution (tenant-scoped): view and manage every employee under that admin.
- Manage employees: register new employee, set status `Registered` / `Active` / `Passed` / `Cancelled` — **blocked when current employee count reaches the Super-Admin-set `employee_limit`**; UI shows remaining slots.
- Attendance: manual logs now; biometric, face recognition, geo-fenced check-in are **roadmap**.
- View all employees' work-summary reports.
- Leave management: applications, approvals, balance/accrual tracking.
- Payroll engine: salary, allowances, deductions, bonuses, overtime, payslips, salary certificates.
- Generate payslip/invoice per employee.
- Per-employee weekly + monthly work summaries (Daily Work History format, see [Section 6](#6--google-data-layer-specification)).
- Real-time dashboards & reporting — branch-wise analytics.
- Import/Export: download backup and upload/restore backup.

### Employee (staff under an Admin)
- **Login only** — no self-registration. Created by Admin with a user ID or email address.
- **Change own password after login** (Profile → Change password tab; Supabase `auth.updateUser({ password })`). Employees cannot change other users' passwords.
- Add attendance.
- Add **daily work summary only** (cannot edit others).
- Apply for leave.
- View **only their own** Daily Work History table (the reference sheet format).
- Attendance shown as a **Smart Diary calendar** (reuse Trava's diary UI).
- Mobile app (Flutter) targets this role.

---

## 4. Authentication flows

### Super Admin
- Bootstrapped/seeded account (created via a one-time secured seed script / Supabase dashboard).
- Role flag `super_admin` set in `profiles.role`.

### Admin
1. Sign up with Google **or** create email/ID + password account.
2. On creation, `admin_status.status = 'Passed'` (pending approval) and the account **cannot access the dashboard** yet.
3. Super Admin reviews and sets status `Active` → Admin can now log in and use the app.
4. Status `Passed`/`Cancelled` blocks access; each transition triggers an email.

```mermaid
flowchart LR
  reg["Admin signs up (Google / email)"] --> passed["status = Passed (pending)"]
  passed -->|Super Admin approves| active["status = Active -> full access"]
  passed -->|Super Admin rejects| cancelled["status = Cancelled -> blocked"]
  active -->|Super Admin suspends| cancelled
```

### Employee
- Admin creates the employee record with a user ID or email.
- Employee receives login-only access (set password on first login / magic link or admin-provided credentials).
- No self-registration path exists in the UI for employees.
- After login, employee can **change their own password** at any time via Profile → Change password (same pattern as Trava Admin profile). Requires an active session; no password reset email flow needed for routine changes.

Access-gating rule (enforced in `ProtectedRoute` + RLS): a session is only allowed into the dashboard if the user's effective status is `Active` for their role.

### Employee limit enforcement (Admin registration)
- Each institution has `employee_limit` (set by Super Admin; default `0` = no slots until Super Admin assigns a limit).
- Before creating a new employee, check: `count(employees where status in ('Registered','Active')) < employee_limit`.
- Enforce in **both** UI (disable "Add employee" + show "X of Y slots used") **and** server-side (Edge Function or DB trigger) so the cap cannot be bypassed.
- Super Admin can increase or decrease the limit at any time; decrease does not auto-delete existing employees but blocks new registrations until count drops below the new limit.

---

## 5. Supabase schema + RLS (identity only)

> Create as SQL migrations under `supabase/migrations/`. Add RLS policies in the same migration as each table. Below is the intended shape; refine types as needed.

### `profiles`
Identity + role for every user (super admin, admin, employee).
- `id uuid pk references auth.users(id) on delete cascade`
- `display_id serial unique`
- `role text not null check (role in ('super_admin','admin','employee'))`
- `full_name text`, `avatar_url text` (admin image; editable only by super admin for admins)
- `phone text`, `address text`, `age int`, `gender text`
- social links: `twitter_url`, `linkedin_url`, `instagram_url`, `facebook_url`, `website_url`
- `created_at timestamptz default now()`, `updated_at timestamptz default now()`

### `institutions`
One per Admin (the tenant).
- `id uuid pk default gen_random_uuid()`
- `admin_id uuid not null references auth.users(id) on delete cascade`
- `institute_name text`, `institute_type text`, `logo_url text` (editable only by super admin)
- `total_employees int default 0`
- `employee_limit int not null default 0` (Super Admin only; max employees the Admin may register; `0` = no slots until Super Admin sets a limit)
- contact: `contact_phone text`, `contact_email text`, `address text`
- `created_at`, `updated_at`

### `employee_limit_history`
Append-only audit of Super Admin limit changes per institution.
- `id uuid pk default gen_random_uuid()`
- `institution_id uuid not null references institutions(id) on delete cascade`
- `admin_id uuid not null references auth.users(id) on delete cascade`
- `previous_limit int not null`, `new_limit int not null`
- `changed_by uuid not null references auth.users(id)` (super admin)
- `note text`
- `created_at timestamptz default now()`

### `admin_status`
Lifecycle of each Admin/institution.
- `id uuid pk default gen_random_uuid()`
- `admin_id uuid not null references auth.users(id) on delete cascade`
- `status text not null check (status in ('Registered','Active','Passed','Cancelled')) default 'Passed'`
- `changed_by uuid references auth.users(id)`
- `note text`
- `created_at timestamptz default now()`
- plus a `admin_status_history` table (append-only) capturing every transition for audit + email triggers.

### `google_credentials`
Encrypted per-admin Google connection. **Never readable by the browser.**
- `admin_id uuid pk references auth.users(id) on delete cascade`
- `google_email text`
- `api_key_encrypted text` (Google API key, if used)
- `oauth_refresh_token_encrypted text`
- `oauth_access_token_encrypted text`, `access_token_expires_at timestamptz`
- `scopes text[]`
- resource IDs created for the tenant: `drive_root_folder_id text`, `workbook_id text` (the institution's master spreadsheet), `docs_templates jsonb`
- `created_at`, `updated_at`
- Encrypt at rest using a server-side key (`ENCRYPTION_KEY`); decrypt only inside Edge Functions.

### `employees`
Identity mirror of each employee (operational data is in Google, but identity/status here).
- `id uuid pk default gen_random_uuid()`
- `institution_id uuid not null references institutions(id) on delete cascade`
- `admin_id uuid not null references auth.users(id) on delete cascade`
- `user_id uuid references auth.users(id)` (nullable until first login created)
- `employee_code text`, `full_name text`, `email text`, `phone text`
- `designation text`, `department text`, `join_date date`
- `status text not null check (status in ('Registered','Active','Passed','Cancelled')) default 'Registered'`
- `sheet_row_ref text` (pointer into Google Sheet, if needed)
- `created_at`, `updated_at`

### `audit_log`
- `id`, `actor_id`, `action`, `target_type`, `target_id`, `metadata jsonb`, `created_at`.

### RLS policy intent
- `super_admin`: **full read/write across all Admins and all their data** — `profiles`, `institutions` (including `employee_limit`), `employee_limit_history`, `admin_status`, `google_credentials` (write of secrets only via Edge Function/service role), and **all `employees` rows platform-wide**.
- `admin`: read/write own `profiles` row (except `avatar_url`/institution `logo_url` which are super-admin-only). Read own `institutions` row including `employee_limit` (read-only; cannot self-update limit). **Full read/write of all `employees` where `admin_id = auth.uid()`** (all employees in their institution). Read own `admin_status` (no self-update). No direct read of `google_credentials` secret columns (Edge Function only).
- `employee`: read own `profiles`/`employees` row; update own password via Supabase Auth only; no access to other tenants or other employees.
- Tenant isolation key: `admin_id = auth.uid()` (admins) and `institution_id in (select id from institutions where admin_id = ...)` chains for employees.
- Cross-level access summary: **Super Admin → all Admins (platform-wide)**; **Admin → all Employees (own institution only)**; **Employee → self only**.

---

## 6. Google data layer specification

Each Admin connects their Google account once. On connect, an Edge Function **provisions the tenant workspace**:
1. Create a Drive root folder: `HRM / {Institute Name}`.
2. Create the master spreadsheet (workbook) inside it with the tabs below.
3. Create Drive subfolders: `Payslips`, `Receipts`, `Backups`, `Logos`.
4. Store created IDs in `google_credentials` (`drive_root_folder_id`, `workbook_id`, etc.).

All reads/writes go through Edge Functions using the admin's tokens. The app talks to Edge Functions, never to Google directly from the browser.

### Tab: `Daily Work History` (mirrors the reference sheet)
Reference: the user's "Daily Work History Report" sheet. One sheet **per employee** (or a single sheet with an `Employee` column — prefer **one tab per employee**, named `WH-{employee_code}`).

Columns:
| Col | Field | Notes |
|---|---|---|
| A | Date | e.g. `17 Jun 2026` |
| B | Week / Day | day of week (supports Bangla labels: রবি, সোম, …) |
| C | Start Time (BD) | local Bangladesh time |
| D | Start Time (UK) | UK time |
| E | End Time (BD) | |
| F | End Time (UK) | |
| G | Total Hours | computed |
| H | Status | `In Progress` / `Completed` / `Leave` / `Holiday` |
| I | Task Description | multi-line, numbered tasks allowed |
| J | Notes | follow-ups / references |

- **Weekly summary**: auto-generated tab `Weekly-{employee_code}` aggregating total hours, days worked, tasks done per ISO week.
- **Monthly summary**: auto-generated tab `Monthly-{employee_code}` aggregating per month.
- Employees can append only to their own sheet (enforced via Edge Function checking the requesting employee identity → sheet mapping).

### Tab: `Attendance`
Columns: `Date`, `Employee Code`, `Employee Name`, `Check In`, `Check Out`, `Total Hours`, `Method` (`Manual` now; `Biometric`/`Face`/`Geo` roadmap), `Location` (geo, roadmap), `Status` (`Present`/`Absent`/`Late`/`Leave`).

### Tab: `Leave`
Columns: `Application ID`, `Employee Code`, `Type` (`Casual`/`Sick`/`Annual`/…), `From`, `To`, `Days`, `Reason`, `Status` (`Pending`/`Approved`/`Rejected`), `Approver`, `Applied At`, `Decided At`.
Plus a `Leave Balance` tab: `Employee Code`, `Type`, `Entitled`, `Taken`, `Accrued`, `Remaining`.

### Tab: `Payroll`
Columns: `Period`, `Employee Code`, `Basic Salary`, `Allowances`, `Overtime`, `Bonus`, `Deductions`, `Gross`, `Net`, `Payslip Link` (Drive URL), `Status` (`Draft`/`Finalized`/`Paid`).

### Tab: `Expenses`
Columns: `Claim ID`, `Employee Code`, `Date`, `Category`, `Amount`, `Receipt Link` (Drive), `Description`, `Status` (`Submitted`/`Approved`/`Rejected`/`Reimbursed`), `Approver`.

### Drive layout
```
HRM/
  {Institute Name}/
    {master workbook spreadsheet}
    Payslips/        # generated payslip PDFs/Docs
    Receipts/        # uploaded expense receipts
    Backups/         # exported backup archives
    Logos/           # institution logo, admin image
```

### Docs templates
- **Payslip** template (Docs → exported to PDF in `Payslips/`, link written to Payroll tab).
- **Salary certificate** template (Docs → PDF).
- Templates use placeholder tokens (`{{employee_name}}`, `{{period}}`, `{{net}}`, …) filled by an Edge Function.

### Gmail
- Used for status-change emails and payslip delivery (see [Section 8](#8--email-notifications)).

### Forms (optional / roadmap)
- Optional employee intake or expense-submission forms whose responses feed a sheet tab.

---

## 7. Feature modules (mapped to goals)

### Super Admin
- **Institution registry**: list/search all admins/institutions with status badges; drill into any admin's full profile and employee roster.
- **Status control**: set `Active`/`Passed`/`Cancelled`; writes `admin_status` + history + triggers email.
- **Employee limit manager**: set, increase, or decrease each admin's `employee_limit`; writes `employee_limit_history`; show current usage (`X of Y slots used`) per institution.
- **Google credentials manager**: securely capture/update each admin's Google API key, Gmail, Sheets, Docs, Drive connection (write-only to encrypted columns via Edge Function).
- **Admin profile manager**: edit admin image + institution logo, and profile info (full name, address, institute name, institute type, total employees, contact phone/email).

### Admin
- **Profile** (Trava-style tabs): Account (image + logo read-only), Personal Details, Social links, Change password.
- **Employee management**: register employee, assign user ID/email, set status (`Registered`/`Active`/`Passed`/`Cancelled`); **blocked at limit** with remaining-slots indicator; access and manage **all employees** in the institution.
- **Attendance**: manual log view + entry; calendar view; biometric/face/geo as roadmap toggles.
- **Work-summary reports**: all employees' Daily Work History + weekly/monthly rollups.
- **Leave management**: review applications, approve/reject, track balances/accruals.
- **Payroll engine**: compute salary + allowances + overtime + bonus − deductions; generate payslip/invoice + salary certificate (PDF to Drive, link emailed).
- **Expense/claims**: receipt capture (upload to Drive), categories, approve/reimburse.
- **Per-employee summaries**: weekly + monthly views in the Daily Work History format.
- **Dashboards & reporting**: real-time, branch-wise analytics (headcount, attendance rate, leave, payroll totals, hours).
- **Import/Export**: download full backup (Supabase identity export + Google data export to `Backups/`); upload/restore backup.

### Employee
- **Change password** (Profile → Change password) after login — own account only.
- **Add attendance** (check-in/out).
- **Add daily work summary** (append to own `WH-{code}` sheet) — own data only.
- **Apply for leave**.
- **View own table** (Daily Work History) — read-only of own rows.
- **Smart Diary calendar** for attendance.

---

## 8. Email notifications

Sent via the relevant party's Gmail API (Edge Function), templated:
- **Admin status change** → email to the Admin when Super Admin sets `Active` / `Passed` / `Cancelled` (include status, reason/note, next steps, login link).
- **Payslip delivery** → email to employee with payslip PDF link when payroll is finalized.
- (Roadmap) leave decision emails, expense reimbursement emails.

Each template: subject, HTML body, pl-text fallback, branded with institution name/logo.

---

## 9. Import / Export (backup & restore)

- **Download backup**: Edge Function exports Supabase identity tables (profiles/institutions/employees/status) as JSON + the institution's Google Sheets data as CSV/XLSX into a zip; stored in Drive `Backups/` and offered as a download.
- **Upload/restore backup**: validate archive, then restore identity rows (Supabase) and re-write Google Sheets tabs. Guard with confirmation + dry-run preview.

---

## 10. UI / UX

- Reuse the existing **Trava design system**: deep green `#1B3B2F` sidebar, orange `#E8651C` accent, fonts **Manrope** (display) + **Inter** (body), rounded cards, soft shadows.
- **Role-aware shell**: the sidebar and routes render based on `profiles.role` (super_admin / admin / employee). Reuse Trava's `Sidebar`, `AppLayout`, `DashboardLayout`, `ProtectedRoute` patterns.
- Reuse Trava's Smart Diary calendar for employee attendance.
- Responsive (mobile-friendly web), accessible (labels, focus states, keyboard nav).
- Status badges: `Active` (green), `Passed` (amber), `Cancelled` (red), `Registered` (gray).

---

## 11. Project structure (fresh)

```
hrm/  (this repo, branch: hrm)
├── src/
│   ├── components/        # Shared UI + role views (SuperAdmin*, Admin*, Employee*)
│   ├── context/           # AuthContext (role-aware), TenantContext
│   ├── hooks/             # useEmployees, usePayroll, useGoogleData, ...
│   ├── layouts/           # AppLayout, DashboardLayout (role-aware)
│   ├── lib/               # supabase client, authRedirect, api (Edge Function client)
│   ├── pages/             # Login, Register(admin), AuthCallback, Profile, role dashboards
│   ├── services/          # client wrappers calling Edge Functions
│   ├── types/             # profile, institution, employee, payroll, leave, attendance
│   ├── utils/             # cn(), formatId, time (BD/UK), money
│   ├── App.tsx            # role-based routing
│   ├── main.tsx
│   └── index.css
├── supabase/
│   ├── migrations/        # schema + RLS (identity only)
│   └── functions/         # Edge Functions (Deno):
│       ├── google-connect/        # OAuth exchange + provision workspace
│       ├── google-token/          # refresh access tokens
│       ├── sheets/                # read/write tabs (attendance, leave, payroll, work, expenses)
│       ├── payroll-generate/      # compute + Docs->PDF payslip
│       ├── email-send/            # Gmail notifications
│       ├── backup-export/         # backup zip
│       └── backup-restore/        # restore
├── mobile/                # Flutter app (employee), added in final phase
├── index.html
├── vite.config.ts
├── tsconfig.json
├── .env.example
└── README.md
```

---

## 12. Phased delivery plan

- **P1 — Foundation & identity.** Scaffold fresh Vite+React+TS+Tailwind app; Supabase client; auth (email/password + Google); `profiles` + role; `ProtectedRoute` with status gating; role-aware shell. Migrations for `profiles`, `institutions` (with `employee_limit`), `employee_limit_history`, `admin_status`(+history), `employees`, `audit_log` with RLS. Employee change-password in Profile.
- **P2 — Admin lifecycle & Google connect.** Super Admin institution registry + status control + status-change emails. `google_credentials` table + `google-connect`/`google-token` Edge Functions; provision tenant Drive folder + master workbook + tabs.
- **P3 — Operational modules.** Attendance (manual + calendar), Daily Work History (employee append + admin view), Leave (apply/approve/balance), Expenses (receipt upload + approve), all backed by Google Sheets via Edge Functions.
- **P4 — Payroll, dashboards, backup.** Payroll engine + payslip/salary-certificate (Docs→PDF in Drive) + payslip email; weekly/monthly summaries; real-time branch-wise dashboards; import/export backup + restore.
- **P5 — Flutter employee mobile app.** Android + iOS (see [Section 13](#13--flutter-employee-mobile-app-brief)).

Each phase ends with: working build, README updates, and a short test checklist.

---

## 13. Flutter employee mobile app brief

- **Scope:** employee-only. No admin/super-admin features.
- **Auth:** Supabase Auth (Flutter SDK) — login only (email/ID + password or magic link). No self-registration.
- **Features:**
  - Change own password after login (Settings / Profile screen).
  - Add attendance (check-in/out) — mirrors web; geo/face as roadmap.
  - Add daily work summary (append to own `WH-{code}` sheet via Edge Function).
  - Apply for leave.
  - View own Daily Work History table (read-only).
  - Attendance as a calendar (Smart Diary equivalent).
- **Data access:** calls the same Supabase Edge Functions as the web app (never talks to Google directly).
- **Platforms:** Android + iOS; shared design tokens (green/orange, Manrope/Inter).

---

## 14. Environment & secrets checklist

Create `.env.local` (web) — never commit. Placeholders to fill with the **new** Supabase project:

```env
# Supabase (NEW project — paste when build starts)
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=
SUPABASE_SERVICE_ROLE_KEY=        # server-side only (Edge Functions); never shipped to browser

# Google OAuth app (HRM)
GOOGLE_OAUTH_CLIENT_ID=
GOOGLE_OAUTH_CLIENT_SECRET=       # server-side only
GOOGLE_OAUTH_REDIRECT_URI=

# Encryption for stored Google tokens/keys (server-side only)
ENCRYPTION_KEY=

# App
VITE_APP_URL=                     # e.g. https://hrm.vercel.app (prod) / http://localhost:5173 (dev)
```

> The repo currently supports both `VITE_` and `NEXT_PUBLIC_` prefixes for Supabase vars (see `src/lib/supabase.ts`). Keep that compatibility in the fresh project.

Supabase dashboard config:
- Auth → URL Configuration → Site URL + Redirect URLs for `/auth/callback` (local + prod).
- Enable Google provider.
- Deploy Edge Functions; set their secrets (`SUPABASE_SERVICE_ROLE_KEY`, Google client secret, `ENCRYPTION_KEY`).

Google Cloud config:
- OAuth consent screen + scopes ([Section 2](#2--tech-stack--non-negotiables)); enable Sheets/Drive/Docs/Gmail APIs; create Web OAuth client with the redirect URI above.

---

## 15. Acceptance criteria (definition of done per area)

- Super Admin can create an Admin, change status, and the Admin receives an email on each change.
- Super Admin can access and manage **all Admins** (institutions, profiles, status, limits, credentials).
- Super Admin can set, increase, and decrease each Admin's `employee_limit`; changes are logged in `employee_limit_history` and take effect immediately.
- Admin can sign up (status `Passed`), is blocked until Super Admin sets `Active`, then logs in.
- Admin can connect Google; provisioning creates the Drive folder + master workbook + all tabs.
- Admin can access and manage **all employees** within their own institution (tenant-scoped).
- Admin can register an employee (login-only) and that employee can log in — **blocked when employee count reaches `employee_limit`** (enforced in UI and server-side).
- Employee can change their own password after first login (web Profile and Flutter Settings).
- Employee can add attendance, append a daily work summary (own sheet only), apply for leave, and view only their own table + calendar.
- Admin can run payroll → payslip PDF in Drive + email to employee.
- Backup download + restore round-trips identity (Supabase) + operational (Google) data.
- RLS verified: Super Admin sees all admins; Admin sees all own-tenant employees; employees see self only; no cross-tenant reads/writes; browser never holds Google secrets.

---

*HRM — built on the Trava foundation. Identity in Supabase, operations in your own Google Workspace.*
