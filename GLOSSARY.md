# Ripe Method

The language of The Ripe Method, a front-end architecture for React + Redux Toolkit apps. Terms only, no implementation.

## Error reporting

**Report**:
Telling the monitoring backend that something went wrong which an engineer should know about. A report never changes what the user sees.
_Avoid_: log, track, capture

**Error**:
A thrown exception. One that a listener catches becomes a failure action with the reason `thrown`. One that no listener catches reaches `onError` of the listener middleware, which reports it with its stack. Always reported.
_Avoid_: exception (when it was handled), crash

**Failure**:
An answer of `{ ok: false, reason }` from an api function, or an exception that a listener caught. Reported, unless `expected.ts` of the monitoring branch lists that reason for that call site.
_Avoid_: error result, rejection

**Failure action**:
The action that a call site dispatches when it meets a failure or an unexpected state. Its payload carries one `failure`, which says where (`<feature>/<function>`), why (a fixed reason), and if it is a failure or an unexpected state. Its reducer case, if it has one, changes what the user sees. The monitoring branch decides if it is reported.
_Avoid_: error action, error event

**Unexpected state**:
A state that the journey must make impossible. Dispatched as a failure action of the kind `unexpected`, and reported at the warning level.
_Avoid_: assertion, invariant violation

**Expected outcome**:
A result that the journey plans for, such as the user cancelling, a device that is not eligible or a form that fails validation. Never reported: `expected.ts` lists it by call site and reason. It belongs to product analytics.
_Avoid_: soft error, benign failure

**Error-reporting seam**:
The one vendor-neutral way an app reports: four calls, to report an error, a failure or an unexpected state, and to set the monitoring context. Everything behind it is the monitoring driver.
_Avoid_: monitoring SDK, logger, error service

**Call site**:
The listener that meets a failure: it catches the exception or reads the `{ ok: false, reason }` of the api function. It dispatches a failure action and never calls the error-reporting seam. An api function is not a call site: it answers, and the listener that called it is the call site.

**Monitoring listener**:
A listener of `src/store/monitoring/`, the one branch that calls the error-reporting seam. `monitoring.listener.ts` sets the monitoring context. `monitoring.failures.listener.ts`, when the operator turns it on, matches each failure action and reports it. Which failures are expected outcomes is decided there and nowhere else, by call site and reason.
_Avoid_: error listener, sink, reporter

**Monitoring context**:
The tags carried by every later report: route, flow, step, release.
_Avoid_: scope, metadata

**Monitoring driver**:
The vendor implementation behind the error-reporting seam. Swapping drivers changes no call site.
_Avoid_: adapter, provider, integration

**Console driver**:
The monitoring driver a new app starts with. It prints reports during development and sends them nowhere.
_Avoid_: stub, noop driver, fake

## Simplicity

**Nuanced bit**:
A construct or a rule whose right use and wrong use look the same where it is written. Telling them apart takes knowledge kept somewhere else, and the wrong use still runs.
_Avoid_: tricky, advanced, edge case, gotcha

**Flat rule**:
A rule with no exception: always or never. One search can tell whether code follows it.
_Avoid_: guideline, convention, best practice, default

**Why**:
One sentence that says what breaks, and for whom, when a rule is not followed. A builder settles a case no rule covers by asking whether it breaks a why.
_Avoid_: rationale, motivation, philosophy

**Shipped code**:
Code a skill carries as real files. A builder copies it and changes only the names it says to change. It is the home of every nuanced bit a Ripe app needs.
_Avoid_: template, snippet, boilerplate

**Nuance mark**:
The note a builder leaves on a nuanced bit written outside shipped code, giving the reason. Each mark is a request to improve the skills.
_Avoid_: TODO, exception comment, suppression

**Proven example**:
An example that ran: its tests passed in an app built for the purpose. Only proven examples go into a skill.
_Avoid_: sample, illustration, sketch

**Uniformity**:
Elements of one kind sharing one shape. A by-product of a simple architecture: observed and reported, never a goal and never a gate.
_Avoid_: consistency score, conformity
