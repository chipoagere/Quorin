# Quorin — CTO Handoff & Path to Launch

_Last updated: 2026-06-07_

This document is the punch list to take Quorin from "feature-complete locally" to
"sellable, hosted product." It's grouped by priority. Items marked **[DONE]** are
already in the codebase; everything else is your team's to finish.

## TL;DR

The application is functionally built: auth, org/team, integrations framework,
compliance engine, AI protocol drafting, reports + tamper-evident audit trail,
billing, onboarding tour, and the marketing/funnel pages. What stands between this
and revenue is mostly **operational** (deploy + managed DB + scheduler), **paid-service
configuration** (Stripe, LLM, email keys), **trust/legal** (auth hardening, DPA,
finalized policies), and **making at least one integration turnkey**.

Estimated effort to first paying customer: roughly 3–6 focused engineering weeks,
plus legal review in parallel.

---

## 0. What was added in the latest session (context)

- **[DONE]** Baseline security headers + `poweredByHeader: false` (`next.config.mjs`).
- **[DONE]** Health probe at `GET /api/health` (200 when DB reachable, 503 otherwise).
- **[DONE]** Draft **Terms** (`/terms`) and **Privacy** (`/privacy`) pages, linked in the
  footer. Marked as drafts — see §6.
- **[DONE]** Playwright smoke tests (`tests/e2e/`, `pnpm test:e2e`) + config.
- **[DONE]** `.env.example` is complete and is the source of truth for configuration.

---

## 1. Deployment & infrastructure — _highest priority, blocks everything_

The app currently runs only locally against a Docker Postgres on port 5434.

- [ ] **Pick a host.** Next.js 15 App Router → Vercel is the path of least resistance.
      A container host (Fly.io / Render / Railway) also works since there's a standard
      Node build (`pnpm build` / `pnpm start`).
- [ ] **Provision managed Postgres** (Neon, Supabase, RDS, etc.). Set `DATABASE_URL`.
- [ ] **Set all environment variables** in the host from `.env.example` (see §2).
- [ ] **Run the schema against prod** before first boot (see §3 — the `onboardedAt`
      column and everything else). A cold prod DB without the schema will 500.
- [ ] **Schedule the poller.** `POST /api/cron/poll` drives integration polling. Wire a
      scheduler (Vercel Cron, GitHub Actions, or host cron) to hit it on an interval and
      send the `x-cron-secret` header matching `CRON_SECRET`.
- [ ] **Domain + TLS.** Point DNS, confirm HTTPS (the HSTS header assumes TLS).
- [ ] **Set `APP_URL`** to the production origin (used to build invite/join links).

## 2. Configure paid services — _code is done, needs accounts/keys_

### Stripe (billing)
Code: `src/lib/stripe.ts`, `src/app/api/billing/{checkout,portal,webhook}/route.ts`,
plans in `src/lib/plans.ts`.

- [ ] Create the **Estonia Stripe account** (Stripe gates by the business's country, so
      the Estonia entity resolves the Zimbabwe issue).
- [ ] Create recurring **Products/Prices** for Starter and Pro; put the price IDs in
      `STRIPE_PRICE_STARTER` / `STRIPE_PRICE_PRO` (and confirm `plans.ts` reads them).
- [ ] Set `STRIPE_SECRET_KEY`.
- [ ] Register the webhook endpoint (`/api/billing/webhook`) in the Stripe dashboard and
      set `STRIPE_WEBHOOK_SECRET`. Signature verification is already implemented.
- [ ] Test the full upgrade → portal → cancel loop in Stripe test mode, then go live.

### LLM provider (AI features)
Code: `src/lib/llm/client.ts` (provider-agnostic).

- [ ] Set **either** `ANTHROPIC_API_KEY` (adds live web search) **or** an OpenAI-compatible
      backend via `LLM_BASE_URL` + `LLM_API_KEY` + `LLM_MODEL`. Without one, AI features
      degrade gracefully but the product is much weaker — treat as required for launch.
- [ ] Confirm the provider's **data-retention/training terms** are acceptable for customer
      data (this matters for the DPA, §6).

### Email (invites, and future password reset)
Code: `src/lib/email.ts` (Resend).

- [ ] Set `RESEND_API_KEY` + `EMAIL_FROM` and verify the sending domain (SPF/DKIM).
      Without it, invites fall back to a copyable link (no email is sent).

## 3. Database migrations — _currently using `db push`_

The project uses `prisma db push` (schema sync), which is fine for dev but not for
auditable prod changes.

- [ ] **Adopt `prisma migrate`.** Baseline the current schema into an initial migration,
      then use `prisma migrate deploy` in CI/CD.
- [ ] **Immediate gotcha:** the `User.onboardedAt` column was added locally via
      `db push`. Any environment created from migrations or an older dump **must** get
      this column or the dashboard will fail to load. Bake it into the baseline migration.
- [ ] Decide backup/restore + point-in-time recovery on the managed DB.

## 4. Auth & account hardening — _table stakes for paid SaaS_

Current: email+password with JWT sessions (`src/lib/auth.ts`), bcrypt hashing, role-based
access. Missing:

- [ ] **Password reset** (email a signed, expiring token → reset page). Email plumbing and
      the token pattern already exist; needs a `PasswordResetToken` model + 2 routes + 1 page.
- [ ] **Email verification** on registration.
- [ ] **Rate limiting / lockout** on `/api/auth/login` and `/api/auth/register`. Use a
      shared store (Upstash Redis or similar) — in-memory won't work on serverless.
- [ ] **Redirect already-signed-in users** away from `/login` and `/register` (the
      `/get-started` funnel already does this; the auth pages are client components and
      don't yet).
- [ ] Review session cookie flags (Secure, HttpOnly, SameSite), `AUTH_SECRET` rotation,
      and session expiry/refresh.

## 5. Integrations — _make at least one turnkey_

Current: a real "connect anything" framework — inbound webhooks
(`/api/webhooks/[integrationId]`), a configurable field-map
(`src/lib/integrations/mapping.ts`), scheduled polling, OAuth start/callback routes, and a
**LabArchives** adapter plus a **generic** adapter (`src/integrations/`).

- [ ] **Register OAuth apps** for each named provider you want to offer and wire their
      client IDs/secrets/scopes. The generic webhook + field-map path works today, but
      named OAuth connectors each need setup.
- [ ] **Build/verify 1–3 marquee adapters** end-to-end against real APIs (e.g. an ELN +
      GitHub), including signature verification on inbound webhooks.
- [ ] Document the "connect anything" flow for customers (how to point a webhook + map
      fields) — it's a genuine differentiator if explained well.

## 6. Legal, privacy & compliance-of-the-business — _do in parallel with eng_

You're selling **compliance** tooling to regulated orgs; they will ask for all of this.

- [ ] **Have counsel finalize** `/terms` and `/privacy` (currently drafts). Fill the
      `[Company legal name]`, registration number, and contact placeholders.
- [ ] **Data Processing Agreement (DPA)** + a maintained **subprocessor list** (host, DB,
      Stripe, Resend, LLM provider).
- [ ] **GDPR** posture (EU/Estonia): lawful basis, data-subject request process, data
      retention, international transfer safeguards (SCCs).
- [ ] Cookie/consent banner if you add analytics.
- [ ] Security one-pager / questionnaire answers for prospective customers.

## 7. Security

- [ ] **Content-Security-Policy.** Not set yet (the app uses inline bootstrap scripts for
      theme + sidebar that would need nonces). Add a nonced CSP via middleware.
- [ ] `pnpm audit` / Dependabot; pin and patch.
- [ ] Secrets management (host secret store, not committed env files). Confirm `.mcp.json`
      and `.env` stay gitignored (they are).
- [ ] Consider a third-party penetration test before enterprise deals.

## 8. Observability & reliability

- [ ] **Error monitoring** (Sentry or similar) on client + server.
- [ ] **Uptime monitoring** pointed at `/api/health`.
- [ ] Structured logging + log retention; alerting on 5xx and webhook failures.
- [ ] DB backups + a tested restore runbook.

## 9. Testing & CI

- [ ] Expand beyond smoke tests: **unit tests for the compliance engine**
      (`src/lib/compliance/`) and **report integrity / hash-chain** (the core trust claims).
- [ ] Add a **CI pipeline** (GitHub Actions): typecheck (`tsc --noEmit`), lint, build, and
      `pnpm test:e2e` against an ephemeral DB.
- [ ] Add auth/billing integration tests (register → login → checkout in Stripe test mode).

## 10. Product polish (post-launch acceptable)

- [ ] **Empty states** for a brand-new account (dashboard, integrations, protocols) with
      "connect your first tool" CTAs — the tour helps but the surfaces are bare.
- [ ] Restyle `/register` to the warm token system (it still uses legacy slate/ink classes;
      the rest of the app uses the OKLCH tokens).
- [ ] Accessibility + performance audit (Lighthouse/axe).

---

## Quick reference

### Environment variables
See `.env.example` — it documents every variable with notes. Required for a real
deployment: `DATABASE_URL`, `AUTH_SECRET`, an LLM key, Stripe keys + price IDs,
Resend keys, `APP_URL`, `CRON_SECRET`.

### Commands
```bash
pnpm install          # deps (runs prisma generate)
pnpm dev              # local dev on :4000
pnpm build && pnpm start
pnpm db:push          # sync schema to DB (dev); move to prisma migrate for prod
pnpm db:seed          # no-op seed (app starts empty by design)
pnpm test:e2e         # Playwright smoke tests
node --env-file=.env --import tsx scripts/_demoseed.ts   # demo org + data
```

### Known gotchas
- **`onboardedAt` migration** — see §3. Easiest thing to forget; breaks the dashboard.
- **Demo seed** (`scripts/_demoseed.ts`) creates org "Northwind Lab (Demo)" with one
  protocol; `admin@demo.test / demodemo12`. It's for demos, not prod.
- **Ports** — dev runs on 4000; the local Docker Postgres is on 5434.
- **Line endings** — repo is developed on Windows; git may warn about LF↔CRLF. Add a
  `.gitattributes` (`* text=auto eol=lf`) to normalize if the team is mixed-OS.
