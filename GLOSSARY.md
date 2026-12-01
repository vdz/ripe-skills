# Ripe Method

The language of The Ripe Method, a front-end architecture for React + Redux Toolkit apps. Terms only, no implementation.

## Error reporting

**Report**:
Telling the monitoring backend that something went wrong which an engineer should know about. A report never changes what the user sees.
_Avoid_: log, track, capture

**Error**:
A thrown exception. One a listener catches becomes a failure action with the reason `thrown`. One no listener catches reaches the listener middleware's `onError`, which reports it with its stack. Always reported.
_Avoid_: exception (when it was handled), crash

**Failure**:
An api function's answer of `{ ok: false, reason }`, or an exception a listener caught. Reported unless the monitoring listener treats that reason, at that call site, as an expected outcome.
_Avoid_: error result, rejection

**Failure action**:
The action a call site dispatches when it meets a failure or an unexpected state. Its payload carries one `failure` that says where (`<branch>/<listener>`), why (a fixed reason), and whether it is a failure or an unexpected state. Its reducer case, if any, changes what the user sees. The monitoring listener decides whether it is reported.
_Avoid_: error action, error event

**Unexpected state**:
A state the journey should make impossible. Dispatched as a failure action marked unexpected, reported at warning level, and never pages anyone.
_Avoid_: assertion, invariant violation

**Expected outcome**:
A result the journey plans for, such as the user cancelling, a device being ineligible or a form failing validation. Never reported: the monitoring listener lists it by call site and reason. It belongs to product analytics.
_Avoid_: soft error, benign failure

**Error-reporting seam**:
The one vendor-neutral way an app reports: four calls, to report an error, a failure or an unexpected state, and to set the monitoring context. Everything behind it is the monitoring driver.
_Avoid_: monitoring SDK, logger, error service

**Call site**:
The listener that meets a failure: it catches the exception or reads the api function's `{ ok: false, reason }`. It dispatches a failure action and never calls the error-reporting seam. An api function is not a call site: it answers, and the listener that called it is.

**Monitoring listener**:
The one listener per app that calls the error-reporting seam, in a Ripe app `store/monitoring/monitoring.listener.ts`. It sets the monitoring context and, when the operator turns it on, matches every failure action and reports it. Which failures are expected outcomes, which are ignored and which are sampled is decided there and nowhere else. The same reason can be expected at one call site and a defect at another, so it decides by call site and reason.
_Avoid_: error listener, sink, reporter

**Monitoring context**:
The tags carried by every later report: route, flow, step, carrier, release.
_Avoid_: scope, metadata

**Monitoring driver**:
The vendor implementation behind the error-reporting seam, such as Sentry. Swapping drivers changes no call site.
_Avoid_: adapter, provider, integration

**Console driver**:
The monitoring driver a new app starts with. It prints reports during development and sends them nowhere.
_Avoid_: stub, noop driver, fake
