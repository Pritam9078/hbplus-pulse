# HB+ Pulse — Cross-Platform Wellness Operations & Management Platform

**HB+ Pulse** is a unified, production-grade internal Wellness Operations Hub built for **HB+** ([https://hbplus.fit/](https://hbplus.fit/)) with **React Native**, **React Native for Web**, **Expo Router**, **TypeScript**, and **Supabase** (PostgreSQL, Auth PKCE, Row Level Security, and `SECURITY DEFINER` RPCs).

- **Live Web App (Netlify):** [https://hbplus-pulse.netlify.app/](https://hbplus-pulse.netlify.app/)
- **Source Repository:** [https://github.com/Pritam9078/hbplus-pulse](https://github.com/Pritam9078/hbplus-pulse)
- **App Scheme & Package:** `hbpluspulse://` · `fit.hbplus.pulse`

One codebase powers **Web**, **Android**, and **iOS** inside a single unified deployment—one login flow, one adaptive shell (`WorkspaceShell`), one shared routing tree (including `/admin` alias), and centralized **Role-Based Access Control (RBAC)** backed by PostgreSQL Row Level Security.

---

## Table of Contents

- [Architecture & Core Principles](#architecture--core-principles)
- [Authentication, Domain Guard & 7-State Account Lifecycle](#authentication-domain-guard--7-state-account-lifecycle)
- [Dynamic RBAC & Permission Matrix](#dynamic-rbac--permission-matrix)
- [Database Schema & Migrations](#database-schema--migrations)
- [Application Routes & Modules](#application-routes--modules)
- [Project Folder Structure](#project-folder-structure)
- [Technology Stack & Brand Design System](#technology-stack--brand-design-system)
- [Local Setup & Provisioning](#local-setup--provisioning)
- [Google OAuth 2.0 Configuration](#google-oauth-20-configuration)
- [Cross-Platform Execution (Web, Android, iOS)](#cross-platform-execution-web-android-ios)
- [Quality Checks, Testing & CI/CD](#quality-checks-testing--cicd)
- [Netlify & Render Deployment](#netlify--render-deployment)
- [Evaluator & Demo Verification Reference](#evaluator--demo-verification-reference)

---

## Architecture & Core Principles

1. **Single Unified Application (No Split Admin Portal):**
   Administrators, Coaches, Nutritionists, and Operational Staff sign in through the exact same portal (`/login` and `/signup`) and operate inside the same `WorkspaceShell`. Navigation items, KPI cards, page actions, and `/admin` governance views dynamically adapt to effective permissions from Supabase.
2. **Database-First Security (Never Frontend-Only):**
   UI components (`PermissionGate`, `ProtectedRoute`) hide unauthorized actions for clean UX, while PostgreSQL RLS policies, `CHECK` constraints, triggers, and `SECURITY DEFINER` RPCs enforce every authorization check on the server—even against direct REST API calls.
3. **Mobile-First Cross-Platform UI:**
   Shared `useResponsive()` breakpoints (`mobile < 768px`, `tablet 768–1023px`, `desktop >= 1024px`) adapt layouts from a collapsible desktop sidebar to a compact tablet rail, expandable mobile search header, bottom quick-nav bar, and slide-over drawer.

---

## Authentication, Domain Guard & 7-State Account Lifecycle

### Multi-Layer `@hbplus.fit` Domain Restriction

Both **Google OAuth 2.0 (PKCE)** and **Email/Password** authentication strictly accept verified emails belonging to `@hbplus.fit` (`EXPO_PUBLIC_ALLOWED_EMAIL_DOMAIN`):

1. **Client Validation (`src/utils/domain.ts`, Zod):** Rejects external domains (`@gmail.com`, `@yahoo.com`, etc.) inline on Sign In and Sign Up.
2. **Session & Callback Gate (`app/(auth)/callback.tsx`, `src/services/authService.ts`):** Immediately after OAuth or password sign-in, `hydrateSessionContext()` checks the verified email domain; unauthorized domains are signed out, audited (`auth.domain_rejected`), and routed to `/restricted` displaying:
   > `"Access restricted. Please login using your official domain email."`
3. **PostgreSQL Enforcement (`003_auth_hooks_and_rpcs.sql`, `004_strict_email_role_guards.sql`):**
   - `public.is_allowed_hb_email(email)`
   - `chk_profiles_official_email` & `chk_access_requests_official_email` constraints
   - `handle_new_auth_user()` trigger (rejects non-`@hbplus.fit` auth inserts)
   - `trg_user_roles_official_email` trigger (prevents role grants for non-official emails)
4. **Cross-Platform Session Persistence (`src/lib/supabase.ts`):** Uses `flowType: 'pkce'`, `expo-secure-store` encrypted native storage on Android/iOS, and browser storage on Web.

### 7-State Account Lifecycle & Profile Gate

```mermaid
flowchart LR
  S1["1. pending_email_verification"] -->|"Email verified"| S2["2. pending_approval"]
  S2 -->|"Super Admin / Admin approves"| S3["3. approved_profile_incomplete"]
  S3 -->|"100% profile saved & validated"| S4["4. active (Full Permitted Actions)"]
  S2 -->|"Rejected"| S5["5. rejected (Blocked)"]
  S2 -->|"Suspended"| S6["6. suspended (Blocked)"]
  S4 -->|"Suspended / Deactivated"| S7["7. suspended / deactivated (Blocked)"]
```

- **Instant Read-Only Pending Mode (`pending_approval`, `approved_profile_incomplete`):** Newly verified `@hbplus.fit` Coach and Nutritionist accounts can explore their permitted workspace immediately with a persistent `ApprovalStatusBanner` showing status, requested role, and profile completion `%`. Sensitive client/clinical health data remains filtered by RLS, and all create/update/delete operations remain blocked (`has_permission()` returns `false`).
- **Mandatory 100% Profile Completion (`/profile-completion`):** Client-side direct `UPDATE` on `profiles` is disabled (`005_onboarding_activation_workflow.sql`). Users save via `save_my_profile()` RPC, which invokes server-side `recompute_profile_completion()` across **10 shared mandatory fields** (or **18 fields** including credentials, experience, specializations, availability, and working hours for Coaches & Nutritionists). Only when `email_verified = true`, admin-approved, and server-calculated completion equals `100%` does status transition to `active`.

---

## Dynamic RBAC & Permission Matrix

Permissions are stored dynamically across `roles`, `permissions` (`38` granular keys across `15` modules), `role_permissions`, `user_roles`, and `user_permissions` (per-user grant/revoke overrides), configurable live inside `/roles` and `/team`.

| Role (`slug`) | Default Scope & Responsibilities |
|---|---|
| **Super Admin** (`super_admin`, protected) | Full platform & governance access (`38/38` permissions), custom role creation, permission matrix edits, audit oversight, and system settings. Protected against modification by lower roles. |
| **Admin** (`admin`, protected) | Operational administration (`users.*`, `clients.*`, `coaches.*`, `nutritionists.*`, `sessions.*`, `tasks.*`, `follow_ups.*`, `reports.*`, `audit.read`, `roles.read`), unable to escalate or edit `super_admin`. |
| **Coach** (`coach`) | Assigned clients (`clients.read`), coach directory, training/rehab sessions (`sessions.read/update`), fitness progress (`fitness_progress.*`), assigned tasks, follow-ups, and reports. |
| **Nutritionist** (`nutritionist`) | Assigned clients (`clients.read`), nutritionist directory, consultation sessions (`sessions.read/update`), meal plans & consultations (`nutrition_plans.*`), assigned tasks, follow-ups, and reports. |
| **Staff** (`staff`) | Cross-team coordination (`dashboard.read`, `clients.read`, `sessions.read`, `tasks.read/create/update`, `follow_ups.read`). |

> **Configurable in Runtime:** Super Admins can create custom roles on `/roles`, toggle any permission bit via `role_permissions`, or grant/revoke individual overrides per user via `user_permissions`—with changes enforced immediately in PostgreSQL RLS (`get_effective_permission_keys()`).

---

## Database Schema & Migrations

Ordered migrations in `supabase/migrations/`:

| File | Purpose |
|---|---|
| `001_rbac_and_core.sql` | Core organization, RBAC, specialist, operations, notification, and audit schema + overlap prevention trigger (`prevent_overlapping_sessions`) |
| `002_rls_policies.sql` | RLS enablement across all tables + non-recursive `SECURITY DEFINER` permission & assignment predicates |
| `003_auth_hooks_and_rpcs.sql` | Domain checks, `handle_new_auth_user()`, `get_my_auth_context()`, `record_auth_event()`, `approve_team_user()`, `update_user_status()` |
| `004_strict_email_role_guards.sql` | Strict `@hbplus.fit` constraint and trigger enforcement on `profiles` and `user_roles` |
| `005_onboarding_activation_workflow.sql` | 7-state lifecycle, `user_permissions`, `access_requests`, `profile_completion`, `can_read_workspace()`, `has_read_permission()`, `recompute_profile_completion()`, `save_my_profile()`, and `reject_team_user()` |
| `seed.sql` | Idempotent seed for departments, system roles, permissions matrix, sample clients, and operational demo data |

**Core Tables (`25`):** `organization_settings`, `departments`, `department_members`, `profiles`, `roles`, `permissions`, `role_permissions`, `user_roles`, `user_permissions`, `access_requests`, `access_invitations`, `profile_completion`, `clients`, `coaches`, `nutritionists`, `client_assignments`, `sessions`, `fitness_progress`, `nutrition_plans`, `consultation_records`, `tasks`, `task_comments`, `follow_ups`, `notifications`, `audit_logs`.

---

## Application Routes & Modules

| Route | Access Level | Description |
|---|---|---|
| `/` | Public / Smart Redirect | Branded HB+ Pulse SaaS Homepage (or auto-redirects signed-in users based on account status) |
| `/login` | Public | Google OAuth 2.0 & Official Email/Password Sign In |
| `/signup` | Public | Coach / Nutritionist registration with password strength & `@hbplus.fit` validation |
| `/callback` | Auth Callback | PKCE code/session exchange, domain guard check, and onboarding routing |
| `/select-role` | Authenticated Onboarding | Post-Google OAuth role picker (Coach or Nutritionist) |
| `/verify-email` | Authenticated Onboarding | Email verification status check & resend guidance |
| `/restricted` | Blocked States | Domain mismatch, suspended, rejected, or deactivated access screen |
| `/(workspace)` | Protected (`dashboard.read`) | Dynamic unified dashboard: KPI cards, upcoming sessions, pending tasks, role widgets |
| `/admin` | Protected (`users.read`) | Unified route alias inside the workspace directing to Team & Access Management |
| `/team` | Protected (`users.read`) | Pending approval queue, user details inspector, role assignment, per-user permission overrides, invites, suspend/deactivate |
| `/roles` | Protected (`roles.read`) | System & custom role management + live 38-permission interactive matrix |
| `/profile-completion` | Authenticated User | Mandatory 100% profile completion tracker, checklist, and section saves |
| `/clients` | Protected (`clients.read`) | Client directory, search/filter, creation, and Coach/Nutritionist assignment modal |
| `/coaches` & `/nutritionists` | Protected (`coaches.read` / `nutritionists.read`) | Specialist rosters, availability, and onboarding management |
| `/sessions` | Protected (`sessions.read`) | Session schedule across 5 categories (`fitness`, `nutrition`, `yoga`, `rehabilitation`, `mental_wellness`) + DB overlap protection |
| `/fitness` & `/nutrition` | Specialist Scoped | Workout progress logs (with metrics JSON) and clinical nutrition plans |
| `/tasks` & `/follow-ups` | Protected (`tasks.read` / `follow_ups.read`) | Operational tasks (`low`–`urgent`, statuses) and client follow-up completion workflows |
| `/reports` | Protected (`reports.read`) | Live Supabase aggregations (sessions by category, tasks, account statuses) + CSV export (`reports.export`) |
| `/notifications` | Authenticated User | Personal alert inbox with unread counts and read/mark-all-read actions |
| `/audit` | Protected (`audit.read`) | Immutable security, auth, and administrative audit event trail |
| `/settings` | Authenticated / `settings.manage` | Personal profile summary, organization policy configuration, and department management |

---

## Project Folder Structure

```text
HB+ Pulse/
├── app/
│   ├── _layout.tsx                       # Root provider, Google Fonts, Supabase auth listener
│   ├── index.tsx                         # Public landing page or status-aware workspace redirect
│   ├── admin.tsx                         # /admin entry inside unified application shell
│   ├── (auth)/                           # login, signup, callback, select-role, verify-email, pending, restricted
│   └── (workspace)/                      # Protected WorkspaceShell + 15 operational & governance modules
├── assets/                               # App icon, adaptive icons, and web favicon
├── scripts/
│   ├── bootstrap-super-admin.mjs         # Server-side initial Super Admin provisioning
│   ├── seed-demo-data.mjs                # Idempotent multi-role demo data seeder (server-side only)
│   └── serve-web.mjs                     # Zero-dependency SPA server + /health endpoint for dist/
├── src/
│   ├── __tests__/authRbac.test.ts        # Unit tests for @hbplus.fit domain guard & RBAC activation rules
│   ├── components/                       # Common UI primitives, Avatar, Badges, StatCard, WorkspaceShell, Banners
│   ├── constants/app.ts                  # Domain rules, exact restriction messages, 7-state statuses
│   ├── features/
│   │   ├── auth/AuthPortalScreen.tsx     # Responsive Sign In / Sign Up portal
│   │   ├── landing/                      # Sticky navbar, Hero preview, Features, Workspaces, Timeline, Security, CTA
│   │   └── rbac/                         # PermissionGate, ProtectedRoute, permission constants, dynamic nav
│   ├── hooks/useResponsive.ts            # Responsive breakpoint hook (mobile / tablet / desktop)
│   ├── lib/supabase.ts                   # Supabase PKCE client + Expo SecureStore adapter
│   ├── services/authService.ts           # Google OAuth, email auth, role selection, profile save, hydration
│   ├── store/                            # Zustand stores (authStore, uiStore)
│   ├── theme/                            # HB+ Purple (#7165D8) & Cyan (#67DCE2) tokens, typography, shadows
│   ├── types/                            # TypeScript schemas for DB rows & RBAC objects
│   └── utils/domain.ts                   # Official domain parser & validator
├── supabase/
│   ├── migrations/001..005_*.sql         # Ordered PostgreSQL schema, RLS & activation migrations
│   └── seed.sql                          # Core roles, permissions & operational seed SQL
├── .github/workflows/ci-cd.yml           # Secret scan, TypeScript check, Expo web build, Netlify deploy
├── .env.example                          # Public environment template
├── app.json                              # Expo cross-platform manifest (Web, Android, iOS)
├── netlify.toml                          # Netlify build & SPA fallback configuration
└── package.json                          # Scripts & dependencies
```

---

## Technology Stack & Brand Design System

| Layer | Technologies |
|---|---|
| **Framework & Routing** | React Native `0.88.2`, Expo `~58.1.4`, React Native Web `^0.21.4`, Expo Router `~58.1.1`, TypeScript `~6.0.3` |
| **State & Validation** | Zustand `^5.1.0`, React Hook Form `^7.93.0`, Hookform Resolvers `^7.0.22`, Zod `^4.6.7` |
| **Icons & Visuals** | Lucide React Native `^1.94.0`, React Native SVG `15.16.0` |
| **Typography** | `@expo-google-fonts/cormorant-garamond`, `@expo-google-fonts/plus-jakarta-sans`, `@expo-google-fonts/inter` |
| **Brand Palette** | Primary Purple `#7165D8`, Cyan Accent `#67DCE2`, Soft Lavender Surfaces `#F6F5FB`, Charcoal Ink `#181824` |
| **Backend** | `@supabase/supabase-js` `^2.120.1` (Auth PKCE, PostgreSQL, RLS, `SECURITY DEFINER` RPCs) |

---

## Local Setup & Provisioning

### 1. Prerequisites
- **Node.js** `20+` and **npm** `10+`
- A **Supabase** project
- A **Google Cloud Console** OAuth 2.0 Web Client

### 2. Install Dependencies & Configure Environment

```bash
npm install
cp .env.example .env
```

Edit `.env` with your **public** Supabase settings (never put `SUPABASE_SECRET_KEY` / `service_role` in `EXPO_PUBLIC_*`):

```env
EXPO_PUBLIC_SUPABASE_URL=https://<your-project-ref>.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=<your-publishable-or-anon-key>
EXPO_PUBLIC_ALLOWED_EMAIL_DOMAIN=hbplus.fit
EXPO_PUBLIC_APP_NAME="HB+ Pulse"
EXPO_PUBLIC_WEB_URL=http://localhost:8081
```

### 3. Apply Database Migrations

In **Supabase Dashboard → SQL Editor**, execute in exact order:
1. `supabase/migrations/001_rbac_and_core.sql`
2. `supabase/migrations/002_rls_policies.sql`
3. `supabase/migrations/003_auth_hooks_and_rpcs.sql`
4. `supabase/migrations/004_strict_email_role_guards.sql`
5. `supabase/migrations/005_onboarding_activation_workflow.sql`
6. `supabase/seed.sql` *(seeds departments, 5 roles, 38 permissions, role-permission matrix, and fictional demo operational records)*

### 4. Bootstrap Initial Super Admin (Server-Side Only)

```bash
SUPABASE_URL=https://<your-project-ref>.supabase.co \
SUPABASE_SECRET_KEY=<your-secret-or-service-role-key> \
SUPER_ADMIN_EMAIL=admin@hbplus.fit \
SUPER_ADMIN_NAME="HB+ Super Admin" \
node scripts/bootstrap-super-admin.mjs
```

### 5. Seed Rich Role-Scoped Demo Data (Optional for Evaluation)

Once your core `@hbplus.fit` role accounts exist, populate clients, assignments, multi-day sessions, fitness progress, nutrition plans, tasks, follow-ups, notifications, and sample pending/incomplete onboarding accounts:

```bash
SUPABASE_URL=https://<your-project-ref>.supabase.co \
SUPABASE_SECRET_KEY=<your-secret-or-service-role-key> \
node scripts/seed-demo-data.mjs
```

---

## Google OAuth 2.0 Configuration

1. In **Google Cloud Console → APIs & Services → Credentials**, create an **OAuth Client ID (Web application)** and set the **Authorized redirect URI**:
   ```text
   https://<your-project-ref>.supabase.co/auth/v1/callback
   ```
2. In **Supabase Dashboard → Authentication → Sign In / Providers → Google**, enable Google and paste your **Client ID** and **Client Secret**.
3. In **Supabase Dashboard → Authentication → URL Configuration → Redirect URLs**, add:
   - `http://localhost:8081/callback`
   - `hbpluspulse://callback`
   - `https://hbplus-pulse.netlify.app/callback`
4. In **Supabase Dashboard → Authentication → Providers → Email**, keep email verification active in production (or temporarily adjust confirmation settings during isolated local QA). Google OAuth automatically verifies `@hbplus.fit` addresses.

---

## Cross-Platform Execution (Web, Android, iOS)

| Platform | Command | Notes |
|---|---|---|
| **Web (Dev)** | `npm run web` | Launches Metro web server on `http://localhost:8081` |
| **Web (Prod Preview)** | `npm run build:web && npm run serve:web` | Exports static `dist/` and serves SPA fallback + `/health` |
| **Android** | `npm run android` | Requires Android Studio / `adb` emulator or Expo Go on physical device |
| **iOS** | `npm run ios` | Requires macOS + Xcode / `simctl` Simulator or Expo Go on iOS device |
| **Android Bundle Verify** | `npx expo export --platform android --output-dir .expo-verify-android` | Verifies Hermes/Android asset compilation without an emulator |
| **iOS Bundle Verify** | `npx expo export --platform ios --output-dir .expo-verify-ios` | Verifies iOS asset compilation without Simulator |

---

## Quality Checks, Testing & CI/CD

### Local Verification Commands

```bash
npm run typecheck   # TypeScript strict check (tsc --noEmit)
npm run lint        # Typecheck + Expo public config validation
npm test            # Domain validation & RBAC activation unit tests (src/__tests__/authRbac.test.ts)
npm run build:web   # Production Expo Web export into dist/
```

### GitHub Actions Workflow ([`.github/workflows/ci-cd.yml`](.github/workflows/ci-cd.yml))

Triggered on pushes and pull requests to `main` / `master`:
1. **Secret Scan:** Fails if `sb_secret_`, `GOCSPX-`, or `service_role` tokens appear inside client/repository files.
2. **Typecheck & Export:** Runs `npm run typecheck` and builds `dist/` via `npm run build:web`.
3. **Netlify Deploy Job:** Uploads `dist` artifact and deploys to production when `NETLIFY_AUTH_TOKEN` and `NETLIFY_SITE_ID` secrets are configured.

---

## Netlify & Render Deployment

### Netlify (Primary Web Hosting — [`netlify.toml`](netlify.toml))
- **Build command:** `npx expo export -p web`
- **Publish directory:** `dist`
- **SPA Redirect Rule:** `/* -> /index.html` (`200`)
- **Required Netlify Environment Variables:**
  - `EXPO_PUBLIC_SUPABASE_URL`
  - `EXPO_PUBLIC_SUPABASE_ANON_KEY`
  - `EXPO_PUBLIC_ALLOWED_EMAIL_DOMAIN=hbplus.fit`
  - `EXPO_PUBLIC_APP_NAME=HB+ Pulse`
  - `EXPO_PUBLIC_WEB_URL=https://hbplus-pulse.netlify.app`

### Render Static/Node SPA Fallback (`scripts/serve-web.mjs`)
- **Build command:** `npm install && npm run build:web`
- **Start command:** `npm run serve:web`
- **Health Check Path:** `/health`

---

## Evaluator & Demo Verification Reference

To evaluate every assessment requirement on the application without modifying production data:

1. **Public SaaS Homepage (`/`):** Inspect desktop/tablet/mobile layouts, navigation links, dashboard mockups, role cards, security overview, and legal modals.
2. **Domain Guard Test (`/login` or `/signup`):** Attempt login or sign-up with `@gmail.com` or `@yahoo.com` → rejected client-side and server-side with `"Access restricted. Please login using your official domain email."`.
3. **Pending Read-Only & 100% Profile Gate:**
   - Sign in as a `pending_approval` `@hbplus.fit` account to verify read-only workspace access, persistent approval banner, masked sensitive client data, and server-blocked mutations.
   - Sign in as an `approved_profile_incomplete` account to verify the mandatory 100% profile completion workflow unlocks operational actions only upon reaching `100%`.
4. **Super Admin Governance (`/admin` or `/team`, `/roles`, `/audit`):**
   - Review pending access requests, approve/reject/suspend users, configure role permissions live, create custom roles, assign specialists to clients, schedule non-overlapping sessions, export CSV reports, and inspect immutable audit logs.
