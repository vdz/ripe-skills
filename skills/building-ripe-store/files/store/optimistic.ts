import type { RootState } from '@/store';
import type { ListenerEffect } from '@/store/types';

type ListenerApi = Parameters<ListenerEffect>[1];

/** What an optimistic write replaced, kept until the server answers. */
export interface Kept<T> {
	/** The value to put back: what the state held before the action.
	 *  Null when a later write replaced what this action wrote; then nothing is put back. */
	toRestore: () => T | null;
}

/** Keeps what `select` returned before the reducer wrote the new value.
 *  Call it first in the effect of the request action, before any `await`. */
export function keepBefore<T>(api: Pick<ListenerApi, 'getOriginalState' | 'getState'>, select: (state: RootState) => T): Kept<T> {
	const before = select(api.getOriginalState());
	const written = select(api.getState());
	return { toRestore: () => (select(api.getState()) === written ? before : null) };
}
