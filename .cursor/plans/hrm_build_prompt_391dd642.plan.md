---
name: HRM Build Prompt
overview: Create a new git branch and author a single comprehensive build-prompt/spec markdown file for "HRM" — a 3-role (Super Admin / Admin / Employee) multi-tenant HR SaaS where Supabase holds only auth/credentials/profiles and each Admin's own Google account (Sheets/Drive/Docs/Forms/Gmail) is the primary operational datastore.
todos:
  - id: branch
    content: Create new git branch 'hrm' off the current branch
    status: completed
  - id: write-spec
    content: Author HRM_BUILD_PROMPT.md at repo root with all 14 sections (roles, auth, Supabase schema+RLS, Google data layer with Daily Work History sheet schema, feature modules per role, email notifications, import/export, UI, project structure, phased plan, Flutter brief, env checklist)
    status: completed
  - id: review
    content: Present the spec file and branch for review; await new Supabase URL/key before any build
    status: completed
isProject: false
---

# HRM SaaS — Build Prompt & New Branch

## Goal of this step
Produce two things only (no app code yet):
1. A new git branch for all HRM work.
2. A single, self-contained build-prompt file `HRM_BUILD_PROMPT.md` at the repo root that a coding agent (or you) can later execute to build the whole app. You will paste the new Supabase URL/key when the build starts.

Defaults chosen (tell me to change any):
- Branch name: `hrm`
- Spec file: `HRM_BUILD_PROMPT.md` (repo root)
- Stack: fresh project, same family as Trava — React 19 + Vite + TypeScript + Tailwind 4 + Supabase (auth/profiles only) + Google APIs (operational data) + Flutter (employee mobile, last phase)
- Reused design tokens: green `#1B3B2F`, orange `#E8651C`, Manrope/Inter

## Architecture the spec will define

```mermaid
flowchart TD
  SA[Super Admin] -->|activate/suspend, set status| ADM[Admin / Institution]
  ADM -->|register & manage| EMP[Employee]
  subgraph supa [Supabase - identity only]
    AUTH[Auth: email+pw / Google OAuth]
    PROF[profiles, institutions, admin_status, google_credentials, employees]
  end
  subgraph google [Per-Admin Google account - operational data]
    SHEET[Sheets: attendance, leave, payroll, work summary, expenses]
    DRIVE[Drive: payslips, receipts, backups, logos]
    DOCS[Docs: salary/exp certificates]
    GMAIL[Gmail API: status + payslip emails]
  end
  SA --- supa
  ADM --- supa
  ADM -->|OAuth tokens stored in Supabase| google
  EMP -->|reads only own rows| SHEET
```

- Supabase = source of truth for: identity, roles, institution profile, admin lifecycle status (Registered/Active/Passed/Cancelled), employee records, and encrypted Google API credentials per admin.
- Google (per admin) = source of truth for operational data: attendance logs, leave applications, payroll runs, expense claims, and the Daily Work History sheets. App reads/writes via Google APIs using each admin's stored OAuth tokens.

## What `HRM_BUILD_PROMPT.md` will contain (section outline)

- **1. Product summary & naming** — "HRM" brand, one-line purpose, target users.
- **2. Tech stack & non-negotiables** — versions, single-file build, RLS-first, env vars (new Supabase project), Google Cloud project + OAuth consent + enabled APIs (Sheets, Drive, Docs, Forms, Gmail).
- **3. Roles & permission matrix** — Super Admin, Admin, Employee capabilities (bullet matrix, not a table).
- **4. Auth flows**
  - Super Admin: seeded/bootstrap account.
  - Admin: Google sign-up or email/id+password → status `Passed` on register → only logs in once Super Admin sets `Active`.
  - Employee: no self-register; created by Admin with user-id/email → login-only.
- **5. Supabase schema + RLS** — `profiles`, `institutions`, `admin_status` (Registered/Active/Passed/Cancelled + history), `google_credentials` (encrypted tokens/keys: API key, Gmail, Sheets, Docs, Drive), `employees` (employee status mirror), audit log. Per-tenant isolation rules.
- **6. Google data layer spec** — exact Sheet/tab schemas the app must create per institution:
  - `Daily Work History` (Date, Week/Day, Start BD|UK, End BD|UK, Total Hours, Status, Task Description, Notes) + auto Weekly summary + Monthly summary rollups (mirrors your reference sheet).
  - Attendance, Leave applications/approvals/balance, Payroll (salary/allowance/deduction/bonus/overtime), Expense claims.
  - Drive folder layout (payslips, receipts, backups, logos); Docs templates (payslip, salary certificate); Forms (optional intake); Gmail send rules.
- **7. Feature modules** (mapped to your goals)
  - Super Admin: institution registry, status control + email notification on status change, manage admin Google credentials, manage admin profile/image/logo + institute info.
  - Admin: profile (Account [image/logo read-only], Personal Details, Social links, Change password), employee management (register/active/passed/cancelled), attendance (manual now; biometric/face/geo-fence as roadmap), work-summary reports, leave mgmt, payroll engine + payslip/invoice + salary certificate, expense/claims, per-employee weekly+monthly summaries, real-time branch-wise dashboards, import/export backup (download/upload).
  - Employee: add attendance, add daily work summary only, apply leave, view only own summary table, attendance shown as Smart Diary calendar, login-only.
- **8. Email notifications** — Gmail API templates: admin status changes (Active/Passed/Cancelled), payslip delivery.
- **9. Import / Export** — backup download + restore upload (Supabase identity export + Google data export).
- **10. UI/UX** — reuse Trava design system, responsive, role-aware sidebar/layout.
- **11. Project structure** — fresh folder tree (src/, supabase/, google/, etc.).
- **12. Phased delivery plan** — P1 auth+roles+schema, P2 admin lifecycle+Google connect, P3 operational modules, P4 dashboards/reports/backup, P5 Flutter employee app (Android/iOS).
- **13. Flutter mobile app brief** — employee-only (attendance, work summary, leave, own table), shared Supabase auth + Google read.
- **14. Env & secrets checklist** — placeholders for new `NEXT_PUBLIC_SUPABASE_URL`, keys, Google OAuth client id/secret, encryption key.

## Steps to execute (after you approve)
1. `git checkout -b hrm` (new branch off current).
2. Write `HRM_BUILD_PROMPT.md` with all sections above.
3. Show you the file; you then provide new Supabase URL/key and we start the build in a later step.

## Open defaults you can override
- Branch name `hrm`, file name `HRM_BUILD_PROMPT.md`, brand literally "HRM".
- Google = primary operational store (per your Note) — confirmed.
- Flutter app is the final phase, employee-only.