import type { PayloadAction } from '@reduxjs/toolkit';

export const FAILURE_KINDS = {
	/** The outside world failed: an api function's `{ ok: false, reason }`, or a caught exception. */
	failure: 'failure',
	/** A state the journey should make impossible. Reported at warning level. */
	unexpected: 'unexpected',
} as const;

export type FailureKind = (typeof FAILURE_KINDS)[keyof typeof FAILURE_KINDS];

/** The reason a caught exception is recorded under. */
export const THROWN = 'thrown';

/** What a failure action says went wrong. `R` narrows the reason for a branch that stores it,
 *  such as a rename that keeps `nameTaken` or `thrown` for its screen. */
export interface Failure<R extends string = string> {
	kind: FailureKind;
	/** The call site, as `<branch>/<listener>` — e.g. `products/fetchProducts`. */
	where: string;
	/** A fixed string, grouped with `where`: the api function's reason, `thrown` for a caught
	 *  exception, or a short name for an unexpected state. Variable facts go in `details`. */
	reason: R;
	/** For logs, never shown as is: the exception's message, the service's own words. */
	message?: string;
	/** The HTTP or service status, when one arrived. */
	status?: string;
	/** Ids and counts that help an engineer act. Never customer data. */
	details?: Record<string, string | number | boolean>;
}

/** The payload of every failure action. A branch's payload may add its own fields beside
 *  `failure` (the id being read, the value to roll back to). */
export interface FailurePayload<R extends string = string> {
	failure: Failure<R>;
}

/** A caught exception as a failure: the reason `thrown`, and the exception's message. */
export function thrownFailure(where: string, error: unknown): Failure<typeof THROWN> {
	const message = error instanceof Error ? error.message : String(error);
	return { kind: FAILURE_KINDS.failure, where, reason: THROWN, message };
}

/** Whether an action is a failure action, from whichever branch. Matching the payload rather than a
 *  list of action types covers a branch added later the day it lands. A type predicate, so it
 *  serves as a listener `matcher` as is. */
export function isFailureAction(action: unknown): action is PayloadAction<FailurePayload> {
	if (typeof action !== 'object' || action === null || !('type' in action) || !('payload' in action)) return false;
	const { type, payload } = action;
	if (typeof type !== 'string' || typeof payload !== 'object' || payload === null || !('failure' in payload)) return false;
	return isFailure(payload.failure);
}

// ── HELPERS ─────────────────────────────────────────────────────

function isFailure(value: unknown): value is Failure {
	if (typeof value !== 'object' || value === null) return false;
	if (!('kind' in value) || !('where' in value) || !('reason' in value)) return false;
	const known = value.kind === FAILURE_KINDS.failure || value.kind === FAILURE_KINDS.unexpected;
	return known && typeof value.where === 'string' && typeof value.reason === 'string';
}
