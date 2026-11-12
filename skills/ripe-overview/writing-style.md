# Writing Style — Ripe Overview

The Overview's value is in the voice. Without these rules, it becomes another generated doc.

---

## 1 · Tense per block

| Block | Tense |
|---|---|
| Block 2, Where you are | Present |
| Block 3, timeline framing | Past |
| Block 7, Where you might go | Conditional / "you" address |

Mixing tenses within a section blurs them.

✗ "The project is settled, and three weeks ago it was a flat pair."
✓ "The project is settled." → in Block 2. "Three weeks ago, this was a flat pair." → in the Block 3 framing.

## 2 · Specific numbers, not vague quantifiers

Vague quantifiers are tells of template fill: "many", "several", "lots of", "a few", "recently", "quite", "fairly".

✗ The project has been quite active lately, with many improvements landing.
✓ Twelve commits in the last week. Three structural refactors. The cadence is steady.

If the number is genuinely uncertain, give a tight range: "fifteen to twenty handlers" — never "many handlers".

## 3 · File paths and SHAs inline

When citing a finding, design doc, or commit, cite it by path or short SHA. Lets the reader jump.

✗ A design doc landed for editable fields.
✓ `docs/designs/2026-05-25-editable-field-lifecycle.html` landed two days ago.

✗ The upload pipeline was refactored a few commits ago.
✓ The upload pipeline grew its seven per-phase actions at `ec12e56`.

## 4 · Observation before summary

Open sections with an observed fact, not a thesis. Construct meaning from facts; let the reader earn the conclusion.

✗ The project is in a "design lots, ship some" phase.
✓ Three live design docs in `docs/designs/`, two open handoffs. Nothing in `src/` has changed since Monday. "Design lots, ship some" pattern.

## 5 · No AI-isms

Write plainly. Name the thing and its number; skip marketing adjectives (robust, seamless, comprehensive), filler openers (moreover, it's worth noting) and openers that start with the project name. A paragraph that sounds like a press release is the signal to rewrite.

## 6 · Length

Block 2 is one paragraph, the Block 3 framing is two sentences, and Block 7 is one intro sentence, 3–5 list items of one sentence each, and a pick of one or two sentences. The prose reads in about a minute.

## 7 · No hedging on the leverage pick

The closing pick of Block 7 is committed: "If you're scoping the next session, X is the highest-leverage pick. [One reason.]"

Don't write "you might consider", "it could be worth", "depending on your priorities". The reader can override; the writer says what they think.

✗ Depending on your priorities, you might consider the editable-field redesign.
✓ If you're scoping the next session, the editable-field redesign is the highest-leverage pick. Most files touched, fewest unknowns.

## 8 · No headers within prose

Prose paragraphs carry no sub-headers; the template's section headings are the only headings in prose. Inside a block, paragraphs flow.

Prose lists are allowed only in Block 7 (the 3–5 open threads). The template's own lists and tables (stalled threads, shipped vs drafted) hold data, not prose.

---

## A sample paragraph that's wrong vs right

✗ **Wrong** — every voice rule violated:

> This project has been quite active recently, with many improvements landing across several branches.

✓ **Right** — every voice rule applied:

> Six store branches: `auth`, `demos`, `current`, `ui`, `app`, `router`. The data gravity is in `demos` and `current` — three quarters of the store code, all the recent activity. `ui` and `app` are quiet utility branches; `router` is canonical, untouched in two weeks.

The right version has half the words and twice the signal. That's the bar.

---

## Final check before writing the file

Run this checklist mentally before the agent commits the report:

1. Tense matches the section it's in.
2. No filler or marketing adjectives present.
3. Every claim has a number or a path.
4. No header within prose.
5. The closing pick is committed, not hedged.
6. The prose fits the template's slots with no overflow.

If any fail, revise.
