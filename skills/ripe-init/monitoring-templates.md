# Monitoring File Templates

The error-reporting seam, its Console driver, the failure-action shape and the monitoring listener.
A new app reports from its first commit, with no vendor account and no vendor package. Terms (report,
error, failure, failure action, unexpected state, call site, monitoring listener, monitoring context,
monitoring driver, Console driver) are the ripe-skills `GLOSSARY.md` ones; the split is ADR 0001, and
who calls the seam is ADR 0002. No substitutions needed.

```
src/lib/modules/monitoring/        the seam: four calls, one driver
├── types.ts                       Report, MonitoringDriver, MonitoringTags
├── consoleDriver.ts               the Console driver
├── driver.ts                      picks the driver — the one file a vendor driver changes
├── index.ts                       reportError · reportFailure · reportUnexpected · setMonitoringContext
└── __tests__/                     the seam's behaviour, seen through the Console driver
src/store/failure.ts               the failure-action payload every call site dispatches
src/store/monitoring/              listener-only branch: no state, no reducer
├── api/monitoring.ts              the front over the seam, the only one in the app
├── monitoring.listener.ts         the monitoring listener: context, and failure actions if on
└── __tests__/monitoring.listener.test.ts
```

**One caller of the seam.** The monitoring listener is the only listener that calls the seam, through
its branch's `api/monitoring.ts` like any other side effect
([building-ripe-store → api.md → Thin Fronts](../building-ripe-store/api.md#thin-fronts-over-libmodules)).
The listener middleware's `onError` uses the same front
([store-templates.md → listener.ts](store-templates.md#srcstorelistenerts)). A call site never reports:
it dispatches a failure action ([building-ripe-store → Reporting failures](../building-ripe-store/SKILL.md#reporting-failures)).
Components never report. A vendor driver (Sentry first) is written behind this seam by a separate vendor-driver
skill outside ripe-skills; it adds a `<vendor>Driver.ts` and changes `driver.ts`, and no call
site moves.

**What is on by default, and what is the operator's call.** Every app gets the seam, the monitoring
context and the `onError` report: with a vendor driver, unhandled exceptions and JS errors reach the
vendor. Reporting *handled* failures, the failure actions call sites dispatch, is the operator's
choice: the engineer running Claude Code turns it on (ripe-init asks; in an existing app, add it
when asked) with the entry in [Reporting handled failures](#reporting-handled-failures-the-operators-call).
Call sites dispatch failure actions either way, so turning it on later touches no call site.

**The app's own layout.** These paths are the ripe-init layout. An app that keeps its listeners
elsewhere (a `listeners/` folder, a feature folder) keeps the monitoring listener where its other
listeners live. What matters is that there is exactly one, and nothing else calls the seam.

---

## src/lib/modules/monitoring/types.ts

```typescript
/** The monitoring context: tags carried by every later report. `release` comes from the driver. */
export interface MonitoringTags {
  route?: string;
  flow?: string;
  step?: string;
  carrier?: string;
  release?: string;
}

/** What helps an engineer act on a report: ids, attempt counts, a status code. Never customer data. */
export type ReportDetails = Record<string, unknown>;

export const REPORT_KINDS = {
  error: 'error',
  failure: 'failure',
  unexpected: 'unexpected',
} as const;

export type ReportKind = typeof REPORT_KINDS[keyof typeof REPORT_KINDS];

export const REPORT_LEVELS = {
  error: 'error',
  warning: 'warning',
} as const;

export type ReportLevel = typeof REPORT_LEVELS[keyof typeof REPORT_LEVELS];

/** One report, as the seam hands it to the driver. */
export interface Report {
  kind: ReportKind;
  /** An unexpected state goes out at warning level, so it never pages anyone. */
  level: ReportLevel;
  /** Where it happened, as `<branch>/<listener>` — e.g. `products/fetchProducts`. */
  where: string;
  /** A failure's reason, an unexpected state's message, or an error's message. */
  message: string;
  /** The caught exception. Error reports only. */
  error?: unknown;
  details?: ReportDetails;
  /** What the backend groups this report by. A failure is grouped by `[where, reason]`, so one
   *  broken call is one issue. Empty leaves grouping to the driver (an error groups by its stack). */
  group: string[];
}

/** The vendor implementation behind the seam. Swapping it changes no call site. */
export interface MonitoringDriver {
  report(report: Report): void;
  /** Merge these tags into the monitoring context. */
  setContext(tags: MonitoringTags): void;
}
```

---

## src/lib/modules/monitoring/consoleDriver.ts

Warns in development with where, reason and details; silent in every other build. It reads
`isDevBuild` from `config.ts`, the one reader of `import.meta.env`.

```typescript
import { isDevBuild } from '@/config';
import type { MonitoringDriver, MonitoringTags } from './types';

let context: MonitoringTags = {};

/** The driver a new app starts with: prints reports during development, sends them nowhere. */
export const consoleDriver: MonitoringDriver = {
  report(report) {
    if (!isDevBuild) return;
    console.warn(`[monitoring] ${report.kind} at ${report.where}: ${report.message}`, {
      level: report.level,
      group: report.group,
      details: report.details,
      error: report.error,
      context,
    });
  },
  setContext(tags) {
    context = { ...context, ...tags };
  },
};
```

---

## src/lib/modules/monitoring/driver.ts

```typescript
/** The app's monitoring driver. A vendor driver replaces this one line. */
export { consoleDriver as driver } from './consoleDriver';
```

---

## src/lib/modules/monitoring/index.ts

The four calls. A report never changes what the user sees, so a driver that throws is contained
here and never reaches the listener.

```typescript
import { driver } from './driver';
import { REPORT_KINDS, REPORT_LEVELS } from './types';
import type { MonitoringTags, Report, ReportDetails } from './types';

export type { MonitoringDriver, MonitoringTags, Report, ReportDetails } from './types';

/** Report an error: a thrown exception, with its stack. The listener middleware's `onError` calls it. */
export function reportError(where: string, error: unknown, details?: ReportDetails): void {
  const message = error instanceof Error ? error.message : String(error);
  send({ kind: REPORT_KINDS.error, level: REPORT_LEVELS.error, where, message, error, details, group: [] });
}

/** Report a failure: a failure action the monitoring listener does not treat as expected. */
export function reportFailure(where: string, reason: string, details?: ReportDetails): void {
  send({ kind: REPORT_KINDS.failure, level: REPORT_LEVELS.error, where, message: reason, details, group: [where, reason] });
}

/** Report an unexpected state: one the journey should make impossible. Warning level. */
export function reportUnexpected(where: string, message: string, details?: ReportDetails): void {
  send({ kind: REPORT_KINDS.unexpected, level: REPORT_LEVELS.warning, where, message, details, group: [] });
}

/** Merge tags into the monitoring context carried by every later report. */
export function setMonitoringContext(tags: MonitoringTags): void {
  try {
    driver.setContext(tags);
  } catch {
    // Monitoring is never allowed to break the app.
  }
}

// ── HELPERS ─────────────────────────────────────────────────────

function send(report: Report): void {
  try {
    driver.report(report);
  } catch {
    // Monitoring is never allowed to break the app.
  }
}
```

---

## src/lib/modules/monitoring/__tests__/monitoring.test.ts

The seam's behaviour through its four calls, observed in the dev console (Vitest runs as a dev
build, so `isDevBuild` is true).

```typescript
import { afterEach, describe, expect, it, vi } from 'vitest';
import { reportError, reportFailure, reportUnexpected, setMonitoringContext } from '..';

const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);

afterEach(() => {
  warn.mockClear();
});

describe('reports in development', () => {
  it('warns a failure with where, reason and details, grouped by where and reason', () => {
    reportFailure('products/fetchProducts', 'timeout', { attempt: 2 });

    expect(warn).toHaveBeenCalledWith(
      '[monitoring] failure at products/fetchProducts: timeout',
      expect.objectContaining({
        level: 'error',
        group: ['products/fetchProducts', 'timeout'],
        details: { attempt: 2 },
      }),
    );
  });

  it('sends an unexpected state at warning level', () => {
    reportUnexpected('flows/checkout', 'step with no screen');

    expect(warn).toHaveBeenCalledWith(
      '[monitoring] unexpected at flows/checkout: step with no screen',
      expect.objectContaining({ level: 'warning' }),
    );
  });

  it('carries the caught exception on an error', () => {
    const boom = new Error('boom');
    reportError('session/boot', boom);

    expect(warn).toHaveBeenCalledWith(
      '[monitoring] error at session/boot: boom',
      expect.objectContaining({ level: 'error', error: boom }),
    );
  });

  it('carries the monitoring context on later reports', () => {
    setMonitoringContext({ route: '/checkout' });
    setMonitoringContext({ flow: 'checkout', step: 'payment' });
    reportFailure('checkout/pay', 'declined');

    expect(warn).toHaveBeenCalledWith(
      expect.any(String),
      expect.objectContaining({ context: { route: '/checkout', flow: 'checkout', step: 'payment' } }),
    );
  });

  it('never throws into its caller', () => {
    warn.mockImplementationOnce(() => {
      throw new Error('console gone');
    });

    expect(() => reportFailure('products/fetchProducts', 'timeout')).not.toThrow();
  });
});
```

---

## src/lib/modules/monitoring/__tests__/monitoring.silent.test.ts

A separate file because `vi.mock` applies to the whole file.

```typescript
import { describe, expect, it, vi } from 'vitest';
import { reportFailure, reportUnexpected } from '..';

vi.mock('@/config', () => ({ isDevBuild: false }));

describe('reports outside development', () => {
  it('prints nothing', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);

    reportFailure('products/fetchProducts', 'timeout');
    reportUnexpected('flows/checkout', 'step with no screen');

    expect(warn).not.toHaveBeenCalled();
  });
});
```

---

## src/store/failure.ts

The payload every failure action carries, and the matcher the monitoring listener uses. It is plain
data, so the action stays serialisable. A call site builds a `Failure` and dispatches its branch's
failure action; it never calls the seam.

```typescript
import type { PayloadAction } from '@reduxjs/toolkit';

export const FAILURE_KINDS = {
  /** The outside world failed: an api function's `{ ok: false, reason }`, or a caught exception. */
  failure: 'failure',
  /** A state the journey should make impossible. Reported at warning level. */
  unexpected: 'unexpected',
} as const;

export type FailureKind = typeof FAILURE_KINDS[keyof typeof FAILURE_KINDS];

/** The reason a caught exception is recorded under. */
export const THROWN = 'thrown';

/** What a failure action says went wrong. */
export interface Failure {
  kind: FailureKind;
  /** The call site, as `<branch>/<listener>` — e.g. `products/fetchProducts`. */
  where: string;
  /** A fixed string, grouped with `where`: the api function's reason, `thrown` for a caught
   *  exception, or a short name for an unexpected state. Variable facts go in `details`. */
  reason: string;
  /** For logs, never shown as is: the exception's message, the service's own words. */
  message?: string;
  /** The HTTP or service status, when one arrived. */
  status?: string;
  /** Ids and counts that help an engineer act. Never customer data. */
  details?: Record<string, string | number | boolean>;
}

/** The payload of every failure action. A branch's payload may add its own fields beside
 *  `failure` (the id being read, the value to roll back to). */
export interface FailurePayload {
  failure: Failure;
}

/** A caught exception as a failure: the reason `thrown`, and the exception's message. */
export function thrownFailure(where: string, error: unknown): Failure {
  const message = error instanceof Error ? error.message : String(error);
  return { kind: FAILURE_KINDS.failure, where, reason: THROWN, message };
}

/** Whether an action is a failure action, from whichever branch. Matching the payload rather than a
 *  list of action types covers a branch added later the day it lands. A type predicate, so it
 *  serves as a listener `matcher` as is. */
export function isFailureAction(action: unknown): action is PayloadAction<FailurePayload> {
  if (typeof action !== 'object' || action === null || !('payload' in action)) return false;
  const { payload } = action;
  if (typeof payload !== 'object' || payload === null || !('failure' in payload)) return false;
  return isFailure(payload.failure);
}

// ── HELPERS ─────────────────────────────────────────────────────

function isFailure(value: unknown): value is Failure {
  if (typeof value !== 'object' || value === null) return false;
  if (!('kind' in value) || !('where' in value) || !('reason' in value)) return false;
  const known = value.kind === FAILURE_KINDS.failure || value.kind === FAILURE_KINDS.unexpected;
  return known && typeof value.where === 'string' && typeof value.reason === 'string';
}
```

A caught exception loses its stack on the way into the payload. A throw whose stack matters is left
uncaught: it reaches `onError`, which reports it with the stack.

---

## src/store/monitoring/api/monitoring.ts

The front over the seam, and the only one in the app: it re-exports exactly the calls the monitoring
listener and `onError` make. No other branch has an `api/monitoring.ts`.

```typescript
export { reportError, setMonitoringContext } from '@/lib/modules/monitoring';
```

With handled failures on, add `reportFailure` and `reportUnexpected`.

---

## src/store/monitoring/monitoring.listener.ts

The monitoring listener: the one listener that calls the seam. It sets the monitoring context from
the router bridge's location action, so every report says where the user was. Add a tag here when
its source is an action this branch can listen to. With handled failures on, it also reports failure
actions ([below](#reporting-handled-failures-the-operators-call)).

```typescript
import type { Listener } from '@/store/types';
import { setLocation } from '@/store/router/router.actions';
import { setMonitoringContext } from './api/monitoring';

export const listener: Listener[] = [
  {
    actionCreator: setLocation,
    effect: (action) => {
      if (!setLocation.match(action)) return;
      setMonitoringContext({ route: action.payload.location.pathname });
    },
  },
];
```

### The monitoring context: where each tag is set

| Tag | Set by | When |
|---|---|---|
| `route` | this listener, on `setLocation` | from the first commit |
| `flow`, `step` | this listener, with the entry below | when the app adds the flow engine |
| `carrier` | this listener, on the action that stores the carrier (the session or device branch's) | when the app learns a carrier; the scaffold has none, so nothing sets it yet |
| `release` | the vendor driver, not a listener: it passes the build's release to its SDK's `release` option, and the vendor's build plugin injects the value at build time | every event carries it; the Console driver has none |

**Flow and step.** When the app adds the flow engine (`building-ripe-flows`), add this entry to the
listener array above. `flowStart` and `flowSetCurrent` both carry `flowId`; the step is read after
the reducer has run:

```typescript
import { isAnyOf } from '@reduxjs/toolkit';
import { flowSetCurrent, flowStart } from '@/store/flows/flows.actions';

  {
    matcher: isAnyOf(flowStart, flowSetCurrent),
    effect: (action, { getState }) => {
      if (!flowStart.match(action) && !flowSetCurrent.match(action)) return;
      const { flowId } = action.payload;
      const step = getState().flows.byId[flowId]?.currentStep ?? undefined;
      setMonitoringContext({ flow: flowId, step });
    },
  },
```

---

## src/store/monitoring/__tests__/monitoring.listener.test.ts

```typescript
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Location } from 'react-router-dom';
import { makeTestHarness } from '@/store/__tests__/makeTestHarness';
import { setLocation } from '@/store/router/router.actions';
import { listener } from '../monitoring.listener';

const monitoring = vi.hoisted(() => ({ setMonitoringContext: vi.fn(), reportError: vi.fn() }));

vi.mock('../api/monitoring', () => monitoring);

beforeEach(() => {
  vi.clearAllMocks();
});

function loc(pathname: string): Location {
  return { pathname, search: '', hash: '', state: null, key: 'test' };
}

describe('monitoring context on setLocation', () => {
  it('tags later reports with the route', async () => {
    const { store } = makeTestHarness(listener);

    store.dispatch(setLocation({ location: loc('/products') }));

    await vi.waitFor(() => expect(monitoring.setMonitoringContext).toHaveBeenCalledWith({ route: '/products' }));
  });
});
```

---

## Reporting handled failures (the operator's call)

Add this when the operator asks to report handled failures (ripe-init's question 2, or a request in
an existing app). It makes the monitoring listener match every failure action and report it, unless
the failure is an expected outcome. The policy lives here and nowhere else: to stop reporting a
failure that turned out to be noise, add it to `EXPECTED`; to sample or rate-limit, do it in this
effect. No call site changes.

Add `reportFailure` and `reportUnexpected` to the front:

```typescript
// src/store/monitoring/api/monitoring.ts
export { reportError, reportFailure, reportUnexpected, setMonitoringContext } from '@/lib/modules/monitoring';
```

Add the entry, the expected outcomes and a helper to `monitoring.listener.ts`:

```typescript
import { FAILURE_KINDS, isFailureAction } from '@/store/failure';
import type { Failure } from '@/store/failure';
import { reportFailure, reportUnexpected, setMonitoringContext } from './api/monitoring';

/** Expected outcomes: reasons a journey plans for, by call site. Never reported; they belong to
 *  product analytics. A reason under `'*'` is expected at every call site. The same reason can be
 *  expected at one call site and a defect at another, so list it under the call site that plans for it. */
const EXPECTED: Record<string, readonly string[]> = {
  '*': ['cancelled'],
  // 'products/fetchProducts': ['notInRegion'], // the catalogue is regional; the screen says so
};

  // …in the listener array:
  {
    matcher: isFailureAction,
    effect: (action) => {
      if (!isFailureAction(action)) return;
      const { failure } = action.payload;
      if (isExpected(failure)) return;
      const details = { ...failure.details, message: failure.message, status: failure.status };
      if (failure.kind === FAILURE_KINDS.unexpected) {
        reportUnexpected(failure.where, failure.reason, details);
        return;
      }
      reportFailure(failure.where, failure.reason, details);
    },
  },

// ── HELPERS ─────────────────────────────────────────────────────

function isExpected({ where, reason }: Failure): boolean {
  return [...(EXPECTED['*'] ?? []), ...(EXPECTED[where] ?? [])].includes(reason);
}
```

`reportFailure` groups by `[where, reason]`, so one broken call is one issue however many times it
fails. The report goes out after the failure action's reducer case has run; the seam contains a
driver that throws, so a report never changes what the user sees.

Add the matching tests to `monitoring.listener.test.ts`: put `reportFailure` and `reportUnexpected`
in the hoisted mock, and add this `describe`. A test-local action stands in for any branch's
failure action, because the listener matches the payload, not the type.

```typescript
import { createAction } from '@reduxjs/toolkit';
import { FAILURE_KINDS } from '@/store/failure';
import type { Failure, FailurePayload } from '@/store/failure';

const somethingFailed = createAction<FailurePayload>('test/somethingFailed');

function failure(reason: string, kind: Failure['kind'] = FAILURE_KINDS.failure): FailurePayload {
  return { failure: { kind, where: 'products/fetchProducts', reason } };
}

describe('reporting failure actions', () => {
  it('reports a failure, grouped by where and reason', async () => {
    const { store } = makeTestHarness(listener);

    store.dispatch(somethingFailed(failure('timeout')));

    await vi.waitFor(() =>
      expect(monitoring.reportFailure).toHaveBeenCalledWith('products/fetchProducts', 'timeout', expect.anything()),
    );
  });

  it('reports an unexpected state as unexpected', async () => {
    const { store } = makeTestHarness(listener);

    store.dispatch(somethingFailed(failure('noActiveCart', FAILURE_KINDS.unexpected)));

    await vi.waitFor(() =>
      expect(monitoring.reportUnexpected).toHaveBeenCalledWith('products/fetchProducts', 'noActiveCart', expect.anything()),
    );
    expect(monitoring.reportFailure).not.toHaveBeenCalled();
  });

  it('does not report an expected outcome', async () => {
    const { store } = makeTestHarness(listener);

    store.dispatch(somethingFailed(failure('cancelled')));
    store.dispatch(somethingFailed(failure('timeout')));

    await vi.waitFor(() => expect(monitoring.reportFailure).toHaveBeenCalled());
    expect(monitoring.reportFailure).toHaveBeenCalledTimes(1);
    expect(monitoring.reportFailure).toHaveBeenCalledWith('products/fetchProducts', 'timeout', expect.anything());
  });
});
```

The expected-outcome test dispatches a reported failure after the expected one and waits for that
report. Listeners run in dispatch order, so once the second report is in, the first one has had its
turn; asserting `not.toHaveBeenCalled()` straight after a dispatch could pass before the effect ran.
