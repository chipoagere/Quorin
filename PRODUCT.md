# Quorin — PRODUCT.md

**What it is.** Compliance middleware for life-science labs. Quorin sits between the
software a lab already runs (LabArchives, Benchling, GitHub, Slack, any webhook) and
the regulatory standards it must meet (21 CFR Part 11, ISO 15189, CLIA). It checks
every action against the lab's protocols the moment it happens, flags violations in
real time, and produces signed, verifiable compliance reports.

**Register.** Mixed. The marketing surface (`/`, `/login`, `/register`) is **brand** —
design is the product. The authenticated app (`/dashboard`, `/protocols`,
`/integrations`, `/reports`, `/team`, `/billing`) is **product** — design serves the
task.

**Audience.** Lab quality managers and bench scientists in regulated environments.
Careful, clinical, accountable. The product must read as trustworthy and precise, not
playful.

**Stack.** Next.js (App Router, RSC) · TypeScript · Tailwind · Prisma/Postgres ·
`motion/react` for animation · `sonner` for toasts.

**Brand identity (committed — preserve).**
- Warm cream neutrals + warm near-black ink + a single amber accent (relace.ai vibe).
  Tokens in `src/app/globals.css` (OKLCH), mirrored to Tailwind in `tailwind.config.ts`.
- Status colors (success / warning / danger) are reserved for compliance state only.
- Type: Bricolage Grotesque (display) + Geist Sans (body/UI) + Geist Mono.
- The palette is neutral by intent. Do not introduce a second brand hue.

**Run.** Pre-existing Docker stack; app on port 3001, Postgres on 5434. See memory.
