# Monitoring File Templates

The error-reporting seam, its Console driver, and the monitoring-context listener. A new app
reports from its first commit, with no vendor account and no vendor package. Terms (report, error,
failure, unexpected state, monitoring context, monitoring driver, Console driver) are the ripe-skills
`GLOSSARY.md` ones; the split is ADR 0001. No substitutions needed.

```
src/lib/modules/monitoring/        the seam: four calls, one driver
├── types.ts                       Report, MonitoringDriver, MonitoringTags
├── consoleDriver.ts               the Console driver
├── driver.ts                      picks the driver — the one file a vendor driver changes
├── index.ts                       reportError · reportFailure · reportUnexpected · setMonitoringContext
└── __tests__/                     the seam's behaviour, seen through the Console driver
src/store/monitoring/              listener-only branch: no state, no reducer
├── api/monitoring.ts              the branch's front over the seam
├── monitoring.listener.ts         sets route (and flow, step) as monitoring context
└── __tests__/monitoring.listener.test.ts
```

Listeners reach the seam only through their own branch's `api/monitoring.ts`, like any other side
effect ([building-ripe-store → api.md → Thin Fronts](../building-ripe-store/api.md#thin-fronts-over-libmodules)).
Components never report. A vendor driver (Sentry first) is written behind this seam by the separate
`setup-fe-error-monitoring` skill; it adds a `<vendor>Driver.ts` and changes `driver.ts`, and no call
site moves.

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

/** Report an error: an exception the app caught and recovered from. */
export function reportError(where: string, error: unknown, details?: ReportDetails): void {
  const message = error instanceof Error ? error.message : String(error);
  send({ kind: REPORT_KINDS.error, level: REPORT_LEVELS.error, where, message, error, details, group: [] });
}

/** Report a failure: an api function's `{ ok: false, reason }` that this call site does not expect. */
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

## src/store/monitoring/api/monitoring.ts

The branch's front: it re-exports exactly the calls this branch makes. A branch that reports adds
its own `api/monitoring.ts` the same way, re-exporting the calls it uses.

```typescript
export { setMonitoringContext } from '@/lib/modules/monitoring';
```

---

## src/store/monitoring/monitoring.listener.ts

Sets the monitoring context from the router bridge's location action, so every report says where
the user was. This listener is where the app's monitoring context lives: add a tag here when its
source is an action this branch can listen to.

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
| `carrier` | the branch that learns the carrier (the session or device listener that stores it), through its own `api/monitoring.ts` | right after that listener stores it; the scaffold has no carrier, so nothing sets it yet |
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
import { describe, expect, it, vi } from 'vitest';
import type { Location } from 'react-router-dom';
import { makeTestHarness } from '@/store/__tests__/makeTestHarness';
import { setLocation } from '@/store/router/router.actions';
import { setMonitoringContext } from '../api/monitoring';
import { listener } from '../monitoring.listener';

vi.mock('../api/monitoring', () => ({ setMonitoringContext: vi.fn() }));

function loc(pathname: string): Location {
  return { pathname, search: '', hash: '', state: null, key: 'test' };
}

describe('monitoring context on setLocation', () => {
  it('tags later reports with the route', async () => {
    const { store } = makeTestHarness(listener);

    store.dispatch(setLocation({ location: loc('/products') }));

    await vi.waitFor(() => expect(setMonitoringContext).toHaveBeenCalledWith({ route: '/products' }));
  });
});
```
