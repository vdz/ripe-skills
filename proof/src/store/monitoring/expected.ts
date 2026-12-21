/** Expected outcomes: reasons a journey plans for, by call site. The monitoring listener never reports them;
 *  they belong to product analytics. A reason under `'*'` is expected at every call site. The same reason can be
 *  expected at one call site and a defect at another, so list it under the call site that plans for it.
 *  This is the app's data: to stop reporting a failure that turned out to be noise, add it here. */
export const EXPECTED: Record<string, readonly string[]> = {
	'*': ['cancelled'],
	// another device has the name: the device page says so
	'devices/renameDevice': ['nameTaken'],
};
