import { reportFailure, reportUnexpected } from '@/shared/api/monitoring';
import { FAILURE_KINDS, isFailureAction } from '@/store/failure';
import type { Failure } from '@/store/failure';
import type { Listener } from '@/store/types';
import { EXPECTED } from './expected';

// Reporting handled failures: the operator's choice. Register it in `listener.ts`, after the listener of the monitoring context.
// Call sites dispatch their failure actions either way, so turning it on touches no call site.
export const listener: Listener[] = [
	// ── HANDLED FAILURES: every failure action, from whichever branch, matched by its payload. ──
	// The policy lives here and nowhere else: what is expected is in `expected.ts`; a sample or a rate limit goes in this effect.
	{
		matcher: isFailureAction,
		effect: (action) => {
			if (!isFailureAction(action)) return;
			const { failure } = action.payload;
			// expected: an outcome the journey plans for
			if (isExpected(failure)) return;
			const details = { ...failure.details, message: failure.message, status: failure.status };
			if (failure.kind === FAILURE_KINDS.unexpected) {
				reportUnexpected(failure.where, failure.reason, details);
				return;
			}
			reportFailure(failure.where, failure.reason, details);
		},
	},
];

// ── HELPERS ─────────────────────────────────────────────────────

function isExpected({ where, reason }: Failure): boolean {
	return [...(EXPECTED['*'] ?? []), ...(EXPECTED[where] ?? [])].includes(reason);
}
