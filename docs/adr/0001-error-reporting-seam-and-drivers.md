# The error-reporting seam lives in Ripe, the drivers live outside it

_Amended by [ADR 0002](0002-one-monitoring-listener-reports-handled-failures.md): call sites no longer report. They dispatch a failure action, and one monitoring listener per app calls the seam. Where this ADR says listeners reach the seam through their own branch's front, read the monitoring branch's front._

Ripe apps report through a vendor-neutral seam, `lib/modules/monitoring`, with four calls: `reportError`, `reportFailure`, `reportUnexpected` and `setMonitoringContext`. ripe-init scaffolds the seam with the Console driver. Listeners reach it through their branch's `api/monitoring` front, like any other api. The vendor drivers (Sentry first) are not part of ripe-skills. They live in the separate `setup-fe-error-monitoring` skill, which writes a driver behind the seam. The same skill gives non-Ripe apps the same four calls. We split it this way so ripe-skills stays vendor-free. Every front-end app also gets one reporting vocabulary, and swapping vendors touches one file per app, never a call site.

## Considered Options

- **Drivers shipped inside ripe-skills** (for example `building-ripe-store/drivers/sentry.md`). Rejected because non-Ripe apps would need a second copy of the Sentry setup, and the two copies would drift.
- **Listeners call the vendor SDK directly.** Rejected because every catch block would be tied to one vendor, and tests would have to mock the SDK.
- **The seam injected through `extra.monitoring`, like the router.** Rejected because monitoring is an ordinary side effect, so it follows the api-front rule and is mocked with `vi.mock` like every other api.

## Consequences

- Each branch that reports carries a thin `api/monitoring.ts` re-export.
- The four-call contract is shared by two packages, so changing it means a coordinated release of ripe-skills and the setup skill.
