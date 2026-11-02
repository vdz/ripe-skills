# Ripe Method

The language of The Ripe Method, a front-end architecture for React + Redux Toolkit apps. Terms only, no implementation.

## Error reporting

**Report**:
Telling the monitoring backend that something went wrong which an engineer should know about. A report never changes what the user sees.
_Avoid_: log, track, capture

**Error**:
A thrown exception that the app caught and recovered from. Always reported.
_Avoid_: exception (when it was handled), crash

**Failure**:
An api function's answer of `{ ok: false, reason }`. Reported unless the call site treats that reason as an expected outcome.
_Avoid_: error result, rejection

**Unexpected state**:
A state the journey should make impossible. Reported at warning level, and never pages anyone.
_Avoid_: assertion, invariant violation

**Expected outcome**:
A result the journey plans for, such as the user cancelling, a device being ineligible or a form failing validation. Never reported. It belongs to product analytics.
_Avoid_: soft error, benign failure

**Call site**:
The listener that decides whether a failure is reported. The same reason can be expected in one journey and a defect in another, so only the call site can tell.

**Monitoring context**:
The tags carried by every later report: route, flow, step, carrier, release.
_Avoid_: scope, metadata

**Monitoring driver**:
The vendor implementation behind the error-reporting seam, such as Sentry. Swapping drivers changes no call site.
_Avoid_: adapter, provider, integration

**Console driver**:
The monitoring driver a new app starts with. It prints reports during development and sends them nowhere.
_Avoid_: stub, noop driver, fake
