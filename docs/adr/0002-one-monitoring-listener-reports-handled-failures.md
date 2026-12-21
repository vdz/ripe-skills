# One monitoring listener reports handled failures

_Amends [ADR 0001](0001-error-reporting-seam-and-drivers.md): the seam, its four calls and the drivers stay as they are. What changes is who calls the seam._

A call site never calls the error-reporting seam. A listener that meets a failure, or a state the journey should make impossible, dispatches its branch's failure action, and the payload describes it: `{ failure: { kind, where, reason, message?, status?, details? } }`. One monitoring listener per app (`store/monitoring/monitoring.listener.ts` in a Ripe app) matches every failure action by that payload shape and calls `reportFailure` or `reportUnexpected`, grouped by `[where, reason]`. Expected outcomes, ignored failures and sampling live in that listener and nowhere else, so changing what is reported, or dropping a failure that turned out to be noise, touches one file. A throw that no listener catches is reported in one place too: the listener middleware's `onError` calls `reportError` with the exception and its stack.

ADR 0001 had each call site report, then dispatch, and decide reason by reason what was expected. That put the reporting policy in every catch block. Each reporting branch needed its own `api/monitoring.ts`, and each listener test mocked it. The failure action was already there for the reducer, so the monitoring listener is one more listener on it. That was the plan in the MCE Academy app's failure shape (D20): an observability sink "attached as one more listener on those actions without touching any feature".

The scope splits in two. **Default:** every app gets the seam, the Console driver, the monitoring context and the `onError` report, so unhandled exceptions and JS errors reach the vendor once a driver is set up. **Optional, the operator's call:** the failure entry in the monitoring listener, which reports handled failures. The engineer running Claude Code turns it on (`ripe-init` asks; an existing app adds it on request). Call sites dispatch failure actions either way, so turning it on later touches no call site.

## Considered Options

- **Report, then dispatch, at every call site (ADR 0001).** Rejected: the policy for each reason was spread over every catch block. Ignoring one noisy failure meant finding its call site, and every listener test had to mock the seam.
- **Middleware that reports every action whose type ends in `Failure`.** Rejected: matching on the type name gives no `where` and no `reason` to group by, and nothing marks an expected outcome. The payload shape carries both, and a listener is the Ripe place for a side effect.
- **The monitoring listener matches a list of failure actions (`isAnyOf(...)`).** Allowed where an app already does it, but not the default: a branch added later goes unreported until someone extends the list. Matching the payload shape covers it the day it lands.

## Consequences

- The `store/monitoring` branch is the only one with an `api/monitoring.ts`. Other branches import no report call, and their listener tests assert the failure action, not a report.
- A caught exception becomes a failure with the reason `thrown` and the exception's message. Its stack is not in the report, because an action payload must stay serialisable. A throw that should keep its stack is left uncaught and reaches `onError`.
- A failure action needs no reducer case. A listener whose failure the user never sees (an optimistic write that stays) still dispatches one, so the monitoring listener sees it.
- `ripe-audit`'s `STORE-M-FAILURE-UNREPORTED` becomes `STORE-M-FAILURE-LOST`: a catch that dispatches no failure action, or a failure action the monitoring listener does not match.
