import type { ListenerEffect } from '@/store/types';

type ListenerApi = Parameters<ListenerEffect>[1];

/** For an action that comes again before its run ends, where only the last one counts: text that the user types.
 *  Call it first in the effect. It stops the earlier runs of this entry that still wait, then it waits `waitMs`.
 *  The code after it runs for the last action only. */
export async function latestRun(api: Pick<ListenerApi, 'cancelActiveListeners' | 'delay'>, waitMs: number): Promise<void> {
	api.cancelActiveListeners();
	await api.delay(waitMs);
}

/** For the clock of the app: a value on the screen that changes with time reads the time from the state.
 *  Call it last in the effect of the one entry that starts the clock. It calls `onTick` each `everyMs`, and it does not return. */
export async function eachTick(api: Pick<ListenerApi, 'delay'>, everyMs: number, onTick: () => void): Promise<void> {
	for (;;) {
		await api.delay(everyMs);
		onTick();
	}
}
