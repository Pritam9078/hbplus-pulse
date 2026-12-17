# HB+ Pulse — Cross-Platform Wellness Operations & Management Platform

HB+ Pulse is a unified, production-oriented internal Wellness Operations Hub built for **HB+** ([https://hbplus.fit/](https://hbplus.fit/)) using **React Native**, **React Native for Web**, **Expo Router**, **TypeScript**, and **Supabase** (PostgreSQL + Auth + RLS + Edge Functions).

One single codebase and single deployed URL power **Web**, **Android**, and **iOS**, with centralized **Role-Based Access Control (RBAC)** dynamically shaping navigation, dashboards, and database access for **Super Admin**, **Admin**, **Coach**, **Nutritionist**, and **Staff**.

---

## Key Features

- **Google OAuth 2.0 (PKCE) & Official Email/Password Login:** Unified authentication via Supabase Auth.
- **Strict `@hbplus.fit` Domain Restriction:**
  - Client-side Zod validation + callback verification + server-side PostgreSQL trigger (`handle_new_auth_user`) + Supabase Edge Function (`validate-domain`).
  - Personal/external domains (e.g., `@gmail.com`, `@yahoo.com`) are rejected and signed out with `"Access restricted. Please login using your official HB+ email address."`.
- **Protected Routes & Lifecycle Governance:**
  - Direct URL access to `/(workspace)` routes or `/admin` without an active approved session redirects immediately to `/login`, `/pending`, or `/restricted`.
  - Account statuses: `pending`, `active`, `suspended`, `deactivated`.
- **Unified Dynamic Workspace & RBAC:**
  - Single application shell (`WorkspaceShell`) with collapsible desktop sidebar, mobile drawer, global search, notification center, and profile menu.
  - Database-backed dynamic RBAC (`roles`, `permissions`, `role_permissions`, `user_roles`) configurable by authorized administrators via the **Roles & Permission Matrix** without code changes.
  - Non-recursive PostgreSQL Row Level Security (`SECURITY DEFINER` helpers: `has_permission`, `is_active_user`, `is_super_admin`, `is_assigned_to_client`).
- **Operational Modules:**
  - **Team & Access Management** (`/team` and `/admin` alias) — Approve pending `@hbplus.fit` users, invite members, assign roles, suspend/reactivate/deactivate.
  - **Roles & Permissions** (`/roles`) — Create custom roles and toggle permissions live.
  - **Clients, Coaches & Nutritionists** (`/clients`, `/coaches`, `/nutritionists`) — Full CRUD + specialist assignments scoped by RLS.
  - **Sessions** (`/sessions`) — Scheduling with backend overlap prevention trigger, status & attendance tracking.
  - **Fitness Progress & Nutrition Plans** (`/fitness`, `/nutrition`) — Role-restricted clinical/coaching logs.
  - **Tasks & Follow-ups** (`/tasks`, `/follow-ups`) — Priority/status workflows.
  - **Reports & Analytics** (`/reports`), **Notifications** (`/notifications`), **Audit Logs** (`/audit`), and **Settings** (`/settings`).

---

## Architecture & Folder Structure

```text
HB+ Pulse/
├── app/
│   ├── _layout.tsx                  # Root layout, fonts, Supabase auth listener
│   ├── index.tsx                    # Session & status router
│   ├── admin.tsx                    # Protected /admin route inside unified shell
│   ├── (auth)/
│   │   ├── login.tsx                # Google OAuth + Email/Password login
│   │   ├── callback.tsx             # PKCE OAuth callback & domain gate
│   │   ├── pending.tsx              # Access pending admin approval screen
│   │   └── restricted.tsx           # Domain / suspension restriction screen
│   └── (workspace)/
│       ├── _layout.tsx              # Protected WorkspaceShell wrapper
│       ├── index.tsx                # Dynamic permission-driven dashboard
│       ├── team/index.tsx           # Team & Access Management
│       ├── roles/index.tsx          # Dynamic RBAC Roles & Permission Matrix
│       ├── clients/index.tsx        # Client directory & assignments
│       ├── coaches/index.tsx        # Coach management
│       ├── nutritionists/index.tsx  # Nutritionist management
│       ├── sessions/index.tsx       # Session scheduling & overlap checks
│       ├── fitness/index.tsx        # Fitness progress logs
│       ├── nutrition/index.tsx      # Nutrition plans
│       ├── tasks/index.tsx          # Operational tasks
│       ├── follow-ups/index.tsx     # Client follow-ups
│       ├── reports/index.tsx        # Live analytics & CSV export
│       ├── notifications/index.tsx  # User notification center
│       ├── audit/index.tsx          # Immutable security audit logs
│       └── settings/index.tsx       # Profile, departments & access policy
├── src/
│   ├── components/                  # Reusable UI, layout, dashboard components
│   ├── constants/app.ts             # Domain, messages, role slugs, types
│   ├── features/rbac/               # PermissionGate, ProtectedRoute, RoleBadge, nav
│   ├── hooks/useResponsive.ts       # Responsive breakpoints
│   ├── lib/supabase.ts              # Cross-platform PKCE & SecureStore client
│   ├── services/authService.ts      # Google OAuth, Email auth, hydration
│   ├── store/                       # Zustand authStore & uiStore
│   ├── theme/                       # HB+ colors, typography, shadows, tokens
│   ├── types/                       # TypeScript domain models
│   └── utils/domain.ts              # Email domain extraction & validation
├── supabase/
│   ├── migrations/
│   │   ├── 001_rbac_and_core.sql
│   │   ├── 002_rls_policies.sql
│   │   └── 003_auth_hooks_and_rpcs.sql
│   ├── functions/validate-domain/index.ts
│   └── seed.sql
├── scripts/bootstrap-super-admin.mjs
├── netlify.toml
├── .env.example
├── app.json
└── package.json
```

---

## Setup Instructions

### 1. Prerequisites
- Node.js 20+ and npm 10+
- A Supabase project
- Google Cloud Console OAuth 2.0 Client (Web application)

### 2. Install Dependencies
```bash
npm install
```

### 3. Environment Configuration
Copy `.env.example` to `.env` and fill in your **public** Supabase values (never put your `service_role` or `sb_secret_` key in `EXPO_PUBLIC_*`):
```env
EXPO_PUBLIC_SUPABASE_URL=https://<your-project-ref>.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=<your-publishable-or-anon-key>
EXPO_PUBLIC_ALLOWED_EMAIL_DOMAIN=hbplus.fit
EXPO_PUBLIC_APP_NAME=HB+ Pulse
EXPO_PUBLIC_WEB_URL=http://localhost:8081
```

### 4. Apply Database Migrations & Seed Data
In your **Supabase Dashboard → SQL Editor**, execute these files in order:
1. `supabase/migrations/001_rbac_and_core.sql`
2. `supabase/migrations/002_rls_policies.sql`
3. `supabase/migrations/003_auth_hooks_and_rpcs.sql`
4. `supabase/seed.sql`

### 5. Bootstrap Initial Super Admin (Server-Side Only)
Provision the first Super Admin outside public registration:
```bash
SUPABASE_URL=https://<your-project-ref>.supabase.co \
SUPABASE_SECRET_KEY=<your-secret-or-service-role-key> \
SUPER_ADMIN_EMAIL=admin@hbplus.fit \
SUPER_ADMIN_NAME="HB+ Super Admin" \
node scripts/bootstrap-super-admin.mjs
```

### 6. Configure Google OAuth 2.0 in Supabase
1. In **Google Cloud Console → APIs & Services → Credentials**, create an **OAuth Client ID (Web application)** and add this **Authorized redirect URI**:
   `https://<your-project-ref>.supabase.co/auth/v1/callback`
2. In **Supabase Dashboard → Authentication → Sign In / Providers → Google**, enable Google and paste your **Client ID** and **Client Secret**.
3. In **Supabase Dashboard → Authentication → URL Configuration → Redirect URLs**, add:
   - `http://localhost:8081/callback`
   - `hbpluspulse://callback`
   - `https://<your-netlify-domain>.netlify.app/callback`

---

## Authentication Flow & Domain Restriction

1. User clicks **Login with Google** (or enters `@hbplus.fit` email + password).
2. Client validates the `@hbplus.fit` domain via Zod (`isAllowedCompanyEmail`) before email requests, and passes `hd=hbplus.fit` on Google OAuth PKCE.
3. On redirect to `/callback` (Web) or `hbpluspulse://callback` (Mobile), `hydrateSessionContext` verifies:
   - Verified email status (`email_confirmed_at`)
   - Domain matches `hbplus.fit` — otherwise signs out immediately, logs `auth.domain_rejected`, and shows `"Access restricted. Please login using your official HB+ email address."`
4. Server-side `handle_new_auth_user()` trigger never provisions a profile for non-`@hbplus.fit` accounts. Eligible `@hbplus.fit` accounts without an admin invitation enter `pending` status until approved via `admin_approve_user`.
5. Suspended or deactivated accounts are blocked both in route guards and in every PostgreSQL RLS policy (`is_active_user()`).

---

## Running Cross-Platform

- **Web:**
  ```bash
  npm run web
  ```
- **Android (Emulator / Device):**
  ```bash
  npm run android
  ```
- **iOS (Simulator / Device):**
  ```bash
  npm run ios
  ```
- **Typecheck & Production Web Export:**
  ```bash
  npm run typecheck
  npm run build:web
  ```

---

## Netlify Web Deployment

1. Connect the GitHub repository to Netlify (or deploy `dist/`).
2. Build settings (pre-configured in `netlify.toml`):
   - **Build command:** `npx expo export -p web`
   - **Publish directory:** `dist`
   - **SPA Redirect:** `/* -> /index.html (200)`
3. Add `EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_ANON_KEY`, `EXPO_PUBLIC_ALLOWED_EMAIL_DOMAIN=hbplus.fit`, and `EXPO_PUBLIC_WEB_URL=https://<your-site>.netlify.app` in Netlify Environment Variables.
4. Add `https://<your-site>.netlify.app/callback` to Supabase **Redirect URLs**.

---

## CI/CD Pipeline (GitHub Actions)

Workflow file: [`.github/workflows/ci-cd.yml`](.github/workflows/ci-cd.yml)

- **On every Push & Pull Request (`quality-and-build`):**
  1. Installs dependencies (`npm ci`).
  2. Runs a secret-leak check ensuring no `sb_secret_` / `GOCSPX-` / `service_role` keys appear in client code.
  3. Runs strict TypeScript checks (`npm run typecheck`).
  4. Exports the Expo Web production bundle (`npm run build:web` → `dist/`).
- **On push to `main` / `master` (`deploy-netlify`):**
  - Automatically deploys `dist/` to Netlify when `NETLIFY_AUTH_TOKEN` and `NETLIFY_SITE_ID` are set in **GitHub Repository → Settings → Secrets and variables → Actions**.

### Required GitHub Actions Secrets
- `EXPO_PUBLIC_SUPABASE_URL`
- `EXPO_PUBLIC_SUPABASE_ANON_KEY`
- `EXPO_PUBLIC_WEB_URL`
- `NETLIFY_AUTH_TOKEN` (from Netlify User Settings → Applications → Personal access tokens)
- `NETLIFY_SITE_ID` (from Netlify Site Configuration → Site details → Site ID)
