---
name: ripe-audit
description: Audit a Ripe codebase for maintenance quality — Ripe-skill compliance, clean-code heuristics, and organisational shape. Produces an interactive HTML report at <project>/docs/audits/<date>-ripe-audit.html with H/M/L-graded findings the reviewer can comment on. Use when the user asks to audit, review for Ripe adherence, or check maintainability before merging / handing off a project.
---

# Ripe Audit

## Mission

**Is the system simple and tiny enough that anyone can pick it up and maintain it?**

The audit answers this through three lenses:

1. **Ripe compliance** — does the code follow the patterns in `building-ripe-store`, `building-ripe-components`, `building-ripe-routing`, `building-ripe-flows`? Reducers stay dumb? Listeners own logic, with I/O behind `store/<branch>/api/`? Components are passive, with `data-*` variants and locale copy? Routes drive composition? Flows are declared, not generated?
2. **Clean code** — are individual files small enough to read in one sitting? Are components shallow enough to follow? Are helpers in the right scope? Is dead code present?
3. **Organisation** — does the folder structure match conventions (one `components/` tree, `lib/{utils,modules}`, one `config.ts`)? Are imports consistent (`@` alias usage)? Are types co-located? Are tests where they should be? Is anything carried over that nothing imports?

A passing audit means a new contributor can read any file in the project and understand what it's doing without having to chase definitions through ten other files. That's the bar.

## When to use

- User says: "audit this for Ripe adherence" / "check this against the Ripe skills" / "review the X branch / src/components against Ripe rules"
- After a feature lands, before merging to main
- On a fresh project before opening it up to team contributions
- When `/ripe-audit` is invoked as a slash command (with or without a scope path)
- Also invoked as `/ripe-audit [scope]`.

The audit is the **standards** axis of a review — Ripe compliance, clean code, organisation. It does not check fidelity to the feature's spec or plan; pair it with whatever spec-review step your workflow has.

## How to run

Run every applicable checklist across the scope (`src/` by default, or the path passed via `/ripe-audit <scope>`), grade per `grading.md`, apply the project's documented deviations as `(Skip)`, write the report from `report-template.html` to `<project>/docs/audits/<YYYY-MM-DD>-ripe-audit.html`, and hand the reviewer the path. They open it, comment per-finding, hit "Copy all comments", and paste back.

See `runner.md` for the full end-to-end sequence.

## Runtime detection

If `package.json` depends on `next`, audit against the Ripe principles ([ripe-next-init/principles.md](../ripe-next-init/principles.md)) and the `ripe-next-*` skills. Grade the principle, not the Vite mechanism: a missing Redux store or React Router isn't a finding. Next-specific findings: `'use client'` higher than needed, DB access outside `lib/db`, runtime CSS-in-JS, `middleware.ts` on 16.x, actions without `requireRole()` + Zod, server data mirrored in a client store.

## Scope

Default: full current state of the project (`src/` tree). The scope can be narrowed via `/ripe-audit <path>` — e.g. `/ripe-audit src/store/upload` for a focused pass.

The audit does NOT modify source files. It only reads. Fixes are the reviewer's call after they see the report.

## Output format

HTML at `<project>/docs/audits/<YYYY-MM-DD>-ripe-audit.html`, built from
[report-template.html](report-template.html) — that file is the authority on the shape. In outline:

- Sticky header with date, branch, commit, copy-comments button
- Mission statement banner ("is the system simple and tiny enough...")
- Severity counts table (H / M / L / OK / Skip)
- Sections per lens (Ripe compliance / clean code / organisation), each finding as a card
- Per-card: location (`path:line`), rule citation, what's wrong, fix as code, why it matters, severity badge
- Per-card: comment textarea for reviewer override
- Verified-compliant ("OK") section at the bottom
- Appendix: skipped / documented-deviation items

The HTML's JavaScript MUST use literal `>` and `&` characters inside `<script>` blocks — browsers don't decode entities inside `<script>`, and entity-escaped JS is a silent parse error. See `report-template.html`.

## Files

| File | What's in it |
|---|---|
| [grading.md](grading.md) | H/M/L/OK/Skip rubric. Auto-grade logic. |
| [runner.md](runner.md) | End-to-end execution sequence — from invocation to report. |
| [checklists/components.md](checklists/components.md) | Per-rule checks against `building-ripe-components` |
| [checklists/store.md](checklists/store.md) | Per-rule checks against `building-ripe-store` |
| [checklists/routing.md](checklists/routing.md) | Per-rule checks against `building-ripe-routing` |
| [checklists/flows.md](checklists/flows.md) | Per-rule checks against `building-ripe-flows` — only when `src/store/flows/` exists |
| [checklists/tests.md](checklists/tests.md) | Per-rule checks against `building-ripe-tests` |
| [checklists/clean-code.md](checklists/clean-code.md) | File size, JSX depth, helper count, dead code |
| [checklists/organisation.md](checklists/organisation.md) | Folder structure, imports, naming, test locations |
| [scripts/nuance-marks.mjs](scripts/nuance-marks.mjs) | Finds each nuanced construct that the builder wrote, and says if it has a `// NUANCED:` mark. Used by `FLOWS-M-NUANCE-NO-MARK`. |
| [scripts/uniformity.mjs](scripts/uniformity.mjs) | Reports the store branches and component folders that do not have the shape of the others. An observation, never a finding. |
| [report-template.html](report-template.html) | Skeleton interactive HTML — fill in findings, write to project's docs/audits/ |
