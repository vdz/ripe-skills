# Renovating a Legacy Config-Driven Flow

## When to read this
- Converting an existing config-driven wizard into a Ripe flow
- The "spec" is a running legacy app, not a fresh design
- Onboarding a new tenant whose journey exists as a legacy flow document
- Reviewing a renovation for behaviour parity

## Contents
- What renovation is (and isn't)
- The Stage-1 loop
- Per-dimension steps: declare the union, the brain skips
- The skip-predicate inversion — absorb it exactly once
- User-skip vs gate-skip — different verdicts
- Reproduce quirks on purpose
- Async correctness under renovation pressure
- Quick verification

*The examples on this page follow an eligibility journey transcribed from a legacy `flows/eligibility` config document.*

## What Renovation Is (and Isn't)

Renovation is still *building a flow* — every rule of [creating-a-flow.md](creating-a-flow.md) and of the other guides applies. The extra discipline is twofold:

1. **The legacy config document is a research instrument, not a runtime dependency.** You transcribe its rules into code; the running app fetches no flow document. Every `flows/eligibility` reference left in source is a provenance *comment*, never a fetch.
2. **Stage 1 preserves observable behaviour exactly.** Product changes — however tempting — are Stage 2 and deferred. Stage 1's only promise is parity.

## The Stage-1 Loop

1. **Reverse-engineer the legacy flow into a human-readable behaviour map.** Steps in order, every gate/skip/fail rule, per-OS or per-dimension variations, the terminal outcomes. This is [Step 0](creating-a-flow.md#step-0--agree-the-journey-with-the-owner), recovered from code instead of designed.
2. **Transcribe every config rule into code** — the step list into the flow's literal entry in `flows.reducer.ts`, the gating/branching/fail-semantics into the listener + pure `lib/utils/<feature>/*.ts`. A rules module opens with a header such as "transcribed VERBATIM from the prod `flows/eligibility` config" — that's the standard.
3. **Reproduce quirks on purpose** (section below). A future reader must not "fix" them in Stage 1 — leave a comment citing the parity requirement.
4. **Verify behaviour parity** step-by-step against the legacy app, then keep a decision trail (see the `show-me-your-work` skill) so a reviewer can trust the reproduction.

## Per-Dimension Steps: Declare the Union, the Brain Skips

Legacy config services overlay steps per device dimension (OS, model). In code: declare the **union** of the variant steps in `flows.reducer.ts`, and let the brain pass over the wrong variant.

```typescript
// a sketch: the skip, as a pure function that the brain calls
export function skipsStep(step: string, deviceOs: DeviceOs): boolean {
	return step === (deviceOs === 'ios' ? FRP_TWIN : FMIP_TWIN);
}
```

The declared list carries both account-lock twins (`FmipQuestion` / `FrpQuestion`). The decision function of the brain ([the-brain-listener.md → A decision is a pure function](the-brain-listener.md#a-decision-is-a-pure-function)) passes over the step that `skipsStep` names, so a run shows the legacy 12 steps. The engine is not changed: `flowStart` takes no step list.

## The Skip-Predicate Inversion — Absorb It Exactly Once

If the legacy dialect uses an object predicate whose **truth means skip**, invert it in one place. Absorbing the inversion twice silently re-flips it.

```typescript
// a sketch: the single inversion
export function shouldRunStep(rule, context): boolean {
	const predicate = rule.predicate;
	if (!predicate) return true;
	if (predicate.type === 'OS') return context.deviceOs !== predicate.os;
	const referenced = context.verdictOf(predicate.stepId);
	const skipSignal = referenced === undefined ? !predicate.expectedResult : referenced.passed === predicate.expectedResult;
	return !skipSignal; // ← legacy truth = SKIP; inverted here and nowhere else
}
```

Related cascade rule: the advance walk records each gate-skip into its walk context **before** evaluating the next step (`resolveAdvance`), mirroring legacy's "record each skip into the results map as you go". Skip it and later predicates read stale verdicts.

## User-Skip vs Gate-Skip — Different Verdicts

They have different downstream meaning; conflating them once let a skipped step count a walk eligible — a real logged bug. Keep **three** shapes apart:

| Verdict shape | Meaning | Pricing | Outcome |
|---|---|---|---|
| `{ passed: false, skipped: true }` (no `answer`) | **gate-skip** — a predicate removed the step | contributes nothing | not a meaningful failure |
| `{ passed: false }` | **fail — and USER skip folds to this** | sends the *fail* option id | meaningful failure |
| `{ passed: false, skipped: true, answer }` | a "Yes, damaged" answer — skipped-shaped but answered | contributes the fail option id | meaningful failure |

The user-skip fold is deliberate (`foldTestVerdict`; product ruling: "the skip for trading should mean fail") — legacy finds no result option for a Skipped verdict and falls back to the FAIL option, so the renovation reproduces that. The `skipped: true` marker stays reserved for gate-skips; the presence of `answer` is what separates an answered skip-shape from a pure gate-skip.

## Reproduce Quirks on Purpose

Behaviour-preserving means legacy quirks are *kept*, not cleaned up, each with a comment citing the parity requirement:

- **"Unknown test counts as pass."** A legacy battery check that bakes `passOnUnknown`: an absent/rejected reading normalizes to `health: unknown`, which is in the passing set. A hard *timeout* is still a fail; a *rejection* is Unknown → pass — that distinction is itself a recorded ruling, so the code keeps it and says why:

```typescript
// src/lib/utils/eligibility/battery.ts
type BatteryHealth = 'good' | 'degraded' | 'unknown';
type BatteryReading = { health: BatteryHealth } | 'absent' | 'rejected' | 'timeout';

// PARITY (Stage 1): legacy passOnUnknown — an absent or rejected reading is Unknown, and Unknown passes.
// A timeout is not Unknown; it fails. Do not "fix" either until Stage 2.
const PASSING_HEALTH: readonly BatteryHealth[] = ['good', 'unknown'];

export const batteryPasses = (reading: BatteryReading): boolean => {
	if (reading === 'timeout') return false;
	const health = reading === 'absent' || reading === 'rejected' ? 'unknown' : reading.health;
	return PASSING_HEALTH.includes(health);
};
```
- **Per-OS predicate gating** — steps gated by OS, not reordered.
- **A skip that folds to a fail for pricing** (the table above).

## Async Correctness Under Renovation Pressure

Renovated steps often front real probes (battery stats, OTAC, IMEI checks). Two patterns are load-bearing:

- **A stored in-flight flag, and `onStep` after every `await`.** The recorded-verdict check alone leaves a window for a second tap before the first `await`. The request stores a flag in the data of its step before the work and returns while the flag is set. After *every* `await` the effect asks `onStep` again and checks that the verdict is not recorded (after the probe, and again after the success-animation hold). The rules: [the-brain-listener.md → A second tap does nothing while the work is in flight](the-brain-listener.md#a-second-tap-does-nothing-while-the-work-is-in-flight) and [→ A listener asks `onStep` again after each `await`](the-brain-listener.md#a-listener-asks-onstep-again-after-each-await).
- **Distinguish "check failed" from "check negative".** An IMEI-blacklist *lookup error* records a retryable non-terminal reason; a *real* blacklist hit is terminal. Collapsing them turns an outage into a rejection.

## Quick Verification

- [ ] The behaviour map exists in writing and the owner signed off on it
- [ ] Every legacy rule is transcribed into a pure `lib/utils/<feature>/` function; the app fetches no flow document
- [ ] The flow's declared `steps` hold the union of variant steps; one pure function names the variant to skip, and the brain calls it
- [ ] The skip-when-true inversion is absorbed exactly once
- [ ] User-skip and gate-skip produce distinct verdict shapes with the intended pricing/outcome fold
- [ ] Every reproduced quirk carries a comment citing the parity requirement
- [ ] Async listeners store an in-flight flag and ask `onStep` after every `await`
- [ ] Parity verified step-by-step against the legacy app, with a decision trail
