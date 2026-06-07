# Quorin — Go-To-Market Checklist

_Last updated: 2026-06-07_

The companion to `CTO-HANDOFF.md`. That doc is how you make the product
launchable; **this doc is how you make it sell.** In compliance software, the
bottleneck is trust and focus, not features. Work top to bottom — earlier phases
gate later ones.

> The single most important near-term goal: **get 3–5 design partners who will
> use Quorin and vouch for it.** Everything else serves that.

---

## Phase 0 — Pick the wedge (do this first, on paper)

You cannot sell "AI compliance for every industry" as an unknown vendor. Narrow it.

- [ ] Choose **one vertical** (e.g. academic/research labs, biotech R&D, or
      software teams needing SOC 2 — pick the one you can reach).
- [ ] Choose **one standard** that's painful and well-defined for that vertical
      (e.g. 21 CFR Part 11, ISO 17025, or SOC 2).
- [ ] Choose **one killer integration** that vertical already lives in (e.g. an ELN
      like Benchling/LabArchives, or GitHub for the SOC 2 lane).
- [ ] Write the **ICP (ideal customer profile)** in 3 lines: who, their pain, what
      they use today.
- [ ] Pass the **competitor test**: describe Quorin the way an incumbent would
      describe themselves. If it sounds the same, sharpen it.
- [ ] Decide the **motion**: founder-led sales (regulated labs, higher price, longer
      cycle) **or** product-led (SOC-2-for-software, self-serve, the Vanta model).
      Your integration strengths fit the software lane well if you want faster traction.

## Phase 1 — Validate demand (before building more)

- [ ] **10–15 discovery interviews** with the ICP. Ask how they handle the chosen
      standard today, what it costs them, what breaks. Don't pitch — listen.
- [ ] Define the **ROI metric** you'll sell on (audit-prep hours saved, findings
      avoided, time-to-evidence). Make it quantifiable.
- [ ] **Land 3–5 design partners**: free or steep discount in exchange for real usage,
      weekly feedback, and a reference/logo. This is the make-or-break milestone.
- [ ] Confirm willingness to pay (get a verbal price they'd accept) before scaling.

## Phase 2 — Earn trust (gates every regulated deal)

- [ ] Start **SOC 2** (Type I, then Type II) and/or **ISO 27001** for Quorin itself.
      Buyers won't trust compliance software that isn't itself certified. (Vanta/Drata
      can run this on your own product.)
- [ ] **Finalize legal with counsel**: Terms, Privacy (drafts already in `/terms`,
      `/privacy`), a **DPA**, and a maintained **subprocessor list**.
- [ ] Publish a **Trust/Security page** (data handling, encryption, audit trail,
      subprocessors, status link).
- [ ] Stand up a **status page** + uptime monitoring on `/api/health`.
- [ ] Collect **2–3 written references / case studies** from design partners with a
      concrete number ("cut audit prep from 3 weeks to 4 days").

## Phase 3 — Prove the product for the wedge

- [ ] Ship **1–3 turnkey integrations** for the chosen vertical (not just the generic
      webhook path). See `CTO-HANDOFF.md` §5.
- [ ] Map the chosen standard to a **ready-made protocol template** so a new customer
      sees value in minutes, not after manual setup.
- [ ] Nail **time-to-first-value**: connect tool → see first checked actions/violations
      in one session. Add empty-state CTAs (handoff §10).
- [ ] If FDA-regulated: prepare **validation/CSV (GAMP)** materials — it's a barrier you
      can turn into a selling point ("we help you validate").

## Phase 4 — Build the GTM machine

- [ ] **Pricing**: finalize tiers and value metric; make billing live (handoff §2).
      Compliance buyers pay for ROI — don't underprice. Free tier for the PLG lane only.
- [ ] **Reposition the site for the wedge** — the homepage should speak to the one
      vertical/standard, not "every industry." Keep breadth as a roadmap line, not the lede.
- [ ] **Demo path**: book-a-demo / contact-sales for the sales lane; frictionless
      self-serve signup for the PLG lane (the `/get-started` funnel is ready).
- [ ] **CRM + lead capture** (even a lightweight one) so nothing leaks.
- [ ] **Content for the wedge**: a deep guide on the chosen standard, an
      "us vs. spreadsheets / vs. incumbent" comparison, and the ROI story.
- [ ] **Distribution**: where the ICP already is — communities, consultants/auditors as
      referral partners, ELN/tool marketplaces, relevant subreddits/Slacks, LinkedIn.

## Phase 5 — Measure & iterate

- [ ] Instrument the funnel: visit → signup → tool connected → first violation seen →
      paid. Find the drop-off.
- [ ] Track **activation** (did they connect a tool + create a protocol?) and
      **time-to-value**.
- [ ] Track **onboarding tour** completion/skip and report exports as leading indicators.
- [ ] Review weekly with design partners; let real usage, not opinion, drive the roadmap.

---

## The next two weeks (if you only do one thing)

1. Write the wedge (Phase 0) on one page.
2. Line up **5 discovery calls** with that ICP.
3. Convert 3 of them into **design partners**.

If you can't get 3 people in your chosen niche to try it and give feedback, that's the
real signal to address — long before more engineering. If you can, you have a business.

_See `CTO-HANDOFF.md` for the engineering work that supports all of the above._
