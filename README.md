# Quorin

Autonomous AI compliance middleware for life science labs. Quorin sits in the
middle of a lab's software workflow, ingests user actions from any connected tool,
evaluates them in real time against the org's compliance protocols (AI-found or
custom), and surfaces violations, accountability, and audit-ready reports.

## What's in this MVP

- **Multi-tenant** organizations (labs) with `ADMIN` / `MEMBER` users and session auth.
- **Connect any software** via a pluggable adapter interface — a **LabArchives** adapter
  plus a **generic** webhook adapter for everything else. Each integration exposes a
  webhook URL + secret; users link their external account so actions are attributed.
- **AI protocol finder**: search any standard and Claude (with web search) drafts a
  structured, editable rule set. Plus a **custom protocol builder**.
- **Hybrid compliance engine**: deterministic rule operators **and** optional
  Claude-based evaluation for free-text/ambiguous rules.
- **Plan-gated tiers** (Free / Starter / Pro / Custom) covering integration, protocol,
  and storage limits, with **Stripe** checkout + billing portal and a Custom (contact
  sales) plan.
- **Dashboard**: compliance overview, actions, violations (who/what), integrations,
  protocols, billing/usage, and an audit log with **CSV export**.
- **Public landing page** with features and pricing.

## Architecture

```
External software ──(webhook)──▶ /api/webhooks/[id]
                                      │
                          adapter.normalize()      src/integrations/*
                                      │
                            attribute to user       src/lib/ingest.ts
                                      │
                       hybrid compliance engine     src/lib/compliance/*
                          (deterministic + LLM)
                                      │
                   ComplianceResult + AuditLog ──▶ Dashboard (src/app/(dashboard))
```

Stack: Next.js (App Router) · TypeScript · Prisma · PostgreSQL · Tailwind ·
Anthropic SDK (optional).

## Prerequisites

- Node 20+ and pnpm
- Docker (for the Postgres database)

## Quick start

```bash
# 1. Start Postgres
docker compose up -d

# 2. Configure env (defaults already match docker-compose)
cp .env.example .env

# 3. Install deps (also runs `prisma generate`)
pnpm install

# 4. Create the schema (Quorin starts empty — no demo data)
pnpm db:push

# 5. Run the app
pnpm dev
```

Open http://localhost:4000. It starts on the **landing page**. Click **Get started**
to register your lab — the first user becomes the org `ADMIN` on the **Free** plan
(1 integration, 1 protocol, 15 GB). Then:

1. **Integrations** → connect any software (any provider name; unknown ones use the
   generic webhook adapter). Copy the webhook URL + secret and link your account.
2. **Protocols** → **Find with AI** (search a standard, review the drafted rules, save)
   or **Create custom**.
3. Send events and watch the dashboard, violations, and audit log populate.

## Try it

- **Simulate live activity** (after connecting an integration): `pnpm simulate 5`
  pushes random events through the real ingestion + compliance pipeline.
- **Send a webhook directly** (URL + secret are shown on the Integrations page). The
  generic adapter accepts `user`, `type`, optional `summary`/`timestamp`/`metadata`:

  ```bash
  curl -X POST http://localhost:4000/api/webhooks/<INTEGRATION_ID> \
    -H "Content-Type: application/json" \
    -H "x-quorin-secret: <SECRET>" \
    -d '{"user":"you@lab.org","type":"record.signed","metadata":{"signed":true}}'
  ```

- **AI protocol finder + LLM rules** use a provider-agnostic LLM layer. Configure a
  **free** backend in `.env` — default is OpenRouter free models (get a free key at
  https://openrouter.ai/keys):

  ```
  LLM_BASE_URL=https://openrouter.ai/api/v1
  LLM_MODEL=meta-llama/llama-3.3-70b-instruct:free
  LLM_API_KEY=<your free key>
  ```

  Works with any OpenAI-compatible endpoint (OpenRouter, Groq, Ollama at
  `http://localhost:11434/v1` with no key, LM Studio, etc.). If `LLM_BASE_URL` is empty
  and `ANTHROPIC_API_KEY` is set, it uses Anthropic instead (which adds **live web
  search** to the protocol finder). With no provider configured, AI search is disabled
  and `LLM`-mode rules record as `SKIPPED`; deterministic rules always run.
- **Stripe billing** needs `STRIPE_SECRET_KEY`, `STRIPE_PRICE_STARTER`, `STRIPE_PRICE_PRO`
  (and `STRIPE_WEBHOOK_SECRET` for the `/api/billing/webhook` endpoint). Without them the
  billing page renders but checkout is disabled.

## Key directories

| Path                          | Purpose                                          |
| ----------------------------- | ------------------------------------------------ |
| `prisma/schema.prisma`        | Data model (orgs, plans, protocols, rules, audit)|
| `src/integrations/`           | Adapter interface + LabArchives + generic        |
| `src/lib/plans.ts`            | Tier definitions (Free/Starter/Pro/Custom)       |
| `src/lib/billing.ts`          | Plan usage + cap enforcement                     |
| `src/lib/stripe.ts`           | Stripe client + price→plan mapping               |
| `src/lib/protocols/`          | AI protocol finder + draft persistence           |
| `src/lib/compliance/`         | Deterministic operators, LLM, engine             |
| `src/lib/ingest.ts`           | Webhook → action → evaluation pipeline           |
| `src/app/api/`                | Auth, webhook, protocols, billing, CSV routes    |
| `src/app/(dashboard)/`        | Dashboard pages + server actions                 |
| `src/app/page.tsx`            | Public marketing landing page                    |

## Not yet built (next milestones)

- Real OAuth/API connectors per provider (currently webhook-based ingestion).
- Actual file upload/storage counting against the storage cap (usage is tracked now).
- Background jobs / streaming for high-volume ingestion.
- Notifications (email/Slack) on new violations.
- Stitch-driven UI refinement (MCP configured in `.mcp.json`).
