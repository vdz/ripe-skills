// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { UnknownAction } from '@reduxjs/toolkit';
import { makeTestHarness } from '@/store/__tests__/makeTestHarness';
import { THROWN, thrownFailure } from '@/store/failure';
import { stateSaveFailure } from '@/store/snapshot/snapshot.actions';
import type { RootState } from '@/store/store';
import { connectPersistence, disconnectPersistence, readSnapshot } from '..';
import { SNAPSHOT_KEY } from '../types';

const NOTHING = { state: {}, savedAt: null };
const put = (value: unknown) => localStorage.setItem(SNAPSHOT_KEY, JSON.stringify(value));
const saved = (): unknown => JSON.parse(localStorage.getItem(SNAPSHOT_KEY) ?? 'null');

const setVisibility = (value: DocumentVisibilityState) => {
	vi.spyOn(document, 'visibilityState', 'get').mockReturnValue(value);
	document.dispatchEvent(new Event('visibilitychange'));
};

/** A store that a test can give a new state to, and that keeps each action that the module dispatches. */
function makeStore() {
	let state: RootState = makeTestHarness().store.getState();
	const dispatched: UnknownAction[] = [];
	return {
		getState: () => state,
		setState: (next: RootState) => {
			state = next;
		},
		dispatch: (action: UnknownAction) => dispatched.push(action),
		dispatched,
	};
}

beforeEach(() => {
	vi.clearAllMocks();
	localStorage.clear();
	vi.useFakeTimers({ now: 5000 });
});

afterEach(() => {
	disconnectPersistence();
	vi.restoreAllMocks();
	vi.useRealTimers();
});

describe('readSnapshot', () => {
	it('returns the state and the time that this build saved', () => {
		put({ buildId: __BUILD_ID__, savedAt: 1000, state: { ui: { theme: 'dark' } } });
		expect(readSnapshot()).toEqual({ state: { ui: { theme: 'dark' } }, savedAt: 1000 });
	});

	it('returns an empty state with no failure when nothing is saved', () => {
		expect(readSnapshot()).toStrictEqual(NOTHING);
	});

	it('returns an empty state with no failure for the snapshot of a different build', () => {
		put({ buildId: 'a different build', savedAt: 1000, state: { ui: { theme: 'dark' } } });
		expect(readSnapshot()).toStrictEqual(NOTHING);
	});

	it('returns an empty state for a value that is not a snapshot', () => {
		put({ theme: 'dark' });
		expect(readSnapshot()).toEqual(NOTHING);
	});

	it('returns an empty state with the failure in it for a value that does not parse', () => {
		localStorage.setItem(SNAPSHOT_KEY, '{"buildId":');
		expect(readSnapshot()).toEqual({ ...NOTHING, failure: expect.objectContaining({ where: 'persistence/readSnapshot', reason: THROWN }) });
	});

	it('returns an empty state with the failure in it for a read that the browser refuses', () => {
		const denied = new DOMException('denied', 'SecurityError');
		vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
			throw denied;
		});
		expect(readSnapshot()).toEqual({ ...NOTHING, failure: thrownFailure('persistence/readSnapshot', denied) });
	});
});

describe('the save when the page goes out of view', () => {
	it('saves nothing at the connect', () => {
		connectPersistence(makeStore());
		expect(saved()).toBeNull();
	});

	it('saves the whole state under the one key, with the build and the time of the save', () => {
		const store = makeStore();
		connectPersistence(store);
		setVisibility('hidden');
		expect(saved()).toEqual({ buildId: __BUILD_ID__, savedAt: 5000, state: store.getState() });
	});

	it('saves the state as it is at the time of the save, over the snapshot saved before', () => {
		const store = makeStore();
		connectPersistence(store);
		setVisibility('hidden');

		const later = { ...store.getState(), clock: { ...store.getState().clock, now: 99 } };
		store.setState(later);
		setVisibility('visible');
		vi.advanceTimersByTime(1000);
		setVisibility('hidden');
		expect(saved()).toEqual({ buildId: __BUILD_ID__, savedAt: 6000, state: later });
	});

	it('does not save when the page comes back into view', () => {
		const setItem = vi.spyOn(Storage.prototype, 'setItem');
		connectPersistence(makeStore());
		setVisibility('visible');
		expect(setItem).not.toHaveBeenCalled();
	});

	it('the snapshot that it saved is the one that readSnapshot returns', () => {
		const store = makeStore();
		connectPersistence(store);
		setVisibility('hidden');
		expect(readSnapshot()).toEqual({ state: store.getState(), savedAt: 5000 });
	});

	it('dispatches the failure of a write that the browser refuses, and the app goes on', () => {
		const full = new DOMException('full', 'QuotaExceededError');
		vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
			throw full;
		});
		const store = makeStore();
		connectPersistence(store);
		expect(() => setVisibility('hidden')).not.toThrow();
		expect(store.dispatched).toEqual([stateSaveFailure({ failure: thrownFailure('persistence/save', full) })]);
	});
});

describe('the timed save', () => {
	it('with a period, saves at each period also', () => {
		const store = makeStore();
		connectPersistence(store, { saveEveryMs: 1000 });

		vi.advanceTimersByTime(999);
		expect(saved()).toBeNull();

		vi.advanceTimersByTime(1);
		expect(saved()).toEqual({ buildId: __BUILD_ID__, savedAt: 6000, state: store.getState() });

		vi.advanceTimersByTime(1000);
		expect(saved()).toEqual({ buildId: __BUILD_ID__, savedAt: 7000, state: store.getState() });
	});

	it('with no period, saves only when the page goes out of view', () => {
		const setItem = vi.spyOn(Storage.prototype, 'setItem');
		connectPersistence(makeStore());
		vi.advanceTimersByTime(60 * 60 * 1000);
		expect(setItem).not.toHaveBeenCalled();
	});
});

describe('connect and disconnect', () => {
	it('a second connect changes nothing: one save for each event', () => {
		const setItem = vi.spyOn(Storage.prototype, 'setItem');
		const store = makeStore();
		connectPersistence(store, { saveEveryMs: 1000 });
		connectPersistence(store, { saveEveryMs: 1000 });

		vi.advanceTimersByTime(1000);
		expect(setItem).toHaveBeenCalledTimes(1);

		setVisibility('hidden');
		expect(setItem).toHaveBeenCalledTimes(2);
	});

	it('after a disconnect, the module saves nothing, and the saved snapshot stays', () => {
		const store = makeStore();
		connectPersistence(store, { saveEveryMs: 1000 });
		setVisibility('hidden');
		const setItem = vi.spyOn(Storage.prototype, 'setItem');

		disconnectPersistence();
		setVisibility('visible');
		setVisibility('hidden');
		vi.advanceTimersByTime(5000);
		expect(setItem).not.toHaveBeenCalled();
		expect(saved()).toEqual({ buildId: __BUILD_ID__, savedAt: 5000, state: store.getState() });
	});

	it('a disconnect with no connect does nothing', () => {
		expect(() => disconnectPersistence()).not.toThrow();
	});
});
