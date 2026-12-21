# Ripe Method

The language of The Ripe Method, a front-end architecture for React + Redux Toolkit apps. Terms only, no implementation.

## Error reporting

**Report**:
Telling the monitoring backend that something went wrong which an engineer should know about. A report never changes what the user sees.
_Avoid_: log, track, capture

**Error**:
A thrown exception that the app caught and recovered from. Always reported. A call of an api function that fails is an error: the function throws.
_Avoid_: exception (when it was handled), crash

**Failure**:
An answer of `{ ok: false, reason }` that the contract of an api function names. The call site plans for each reason, so a failure is an expected outcome and is not reported. A failed call that no contract names is an error: the function throws.
_Avoid_: error result, rejection

**Expected outcome**:
A result the journey plans for, such as the user cancelling, a device being ineligible or a form failing validation. Never reported. It belongs to product analytics.
_Avoid_: soft error, benign failure

**Error-reporting seam**:
The one vendor-neutral way an app reports: two calls, to report an error and to set the monitoring context. Everything behind it is the monitoring driver.
_Avoid_: monitoring SDK, logger, error service

**Call site**:
App code that calls the error-reporting seam; in a Ripe app, a listener. It reports each error that it catches.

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
