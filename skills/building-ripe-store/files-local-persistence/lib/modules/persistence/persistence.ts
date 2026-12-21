import { thrownFailure } from '@/store/failure';
import { stateSaveFailure } from '@/store/snapshot/snapshot.actions';
import type { StateRestorePayload } from '@/store/snapshot/types';
import { SNAPSHOT_KEY } from './types';
import type { PersistedStore, PersistenceOptions, SavedSnapshot } from './types';

const NOTHING: StateRestorePayload = { state: {}, savedAt: null };

let connected: PersistedStore | null = null;
let timer: ReturnType<typeof setInterval> | null = null;

/** The snapshot that this build saved, as the payload of `stateRestore`. Nothing saved, or a snapshot of a different build: an empty state.
 *  It does not throw. The boot file calls it before the store exists, and no listener is round that call, so the `try` is here:
 *  a read that the browser refuses, or a value that does not parse, gives an empty state with the failure in it.
 *  The boot file dispatches the answer as `stateRestore`, so the failure reaches the monitoring listener once the store exists. */
export function readSnapshot(): StateRestorePayload {
	try {
		const text = localStorage.getItem(SNAPSHOT_KEY);
		if (text === null) return NOTHING;
		const saved: unknown = JSON.parse(text);
		if (!isSavedSnapshot(saved) || saved.buildId !== __BUILD_ID__) return NOTHING;
		return { state: saved.state, savedAt: saved.savedAt };
	} catch (error) {
		return { ...NOTHING, failure: thrownFailure('persistence/readSnapshot', error) };
	}
}

/** Connects the module to the store. From this call on, the module saves the whole state each time the page goes out of view:
 *  the user closes the tab, reloads it, goes to a different tab or to a different site. With `saveEveryMs`, it saves at that period also.
 *  Safe to call again: a connected module stays as it is. */
export function connectPersistence(store: PersistedStore, options: PersistenceOptions = {}): void {
	if (connected !== null) return;
	connected = store;
	document.addEventListener('visibilitychange', onVisibilityChange);
	if (options.saveEveryMs !== undefined) timer = setInterval(save, options.saveEveryMs);
}

/** Stops the saves. The saved snapshot stays in the storage. Safe to call when the module is not connected. */
export function disconnectPersistence(): void {
	document.removeEventListener('visibilitychange', onVisibilityChange);
	if (timer !== null) clearInterval(timer);
	timer = null;
	connected = null;
}

// ── HELPERS ─────────────────────────────────────────────────────

function onVisibilityChange(): void {
	if (document.visibilityState === 'hidden') save();
}

/** Saves the whole state over the snapshot saved before, with the build and the time of the save.
 *  It does not throw. No listener is round this call, so the `try` is here:
 *  a write that the browser refuses, such as a full storage, is dispatched as a failure, and the app goes on. */
function save(): void {
	if (connected === null) return;
	try {
		const snapshot: SavedSnapshot = { buildId: __BUILD_ID__, savedAt: Date.now(), state: connected.getState() };
		localStorage.setItem(SNAPSHOT_KEY, JSON.stringify(snapshot));
	} catch (error) {
		connected.dispatch(stateSaveFailure({ failure: thrownFailure('persistence/save', error) }));
	}
}

/** The state inside is not tested field by field: the same build wrote it, so it has the shape of the state of this build. */
function isSavedSnapshot(value: unknown): value is SavedSnapshot {
	return (
		typeof value === 'object' &&
		value !== null &&
		'buildId' in value &&
		typeof value.buildId === 'string' &&
		'savedAt' in value &&
		typeof value.savedAt === 'number' &&
		'state' in value &&
		typeof value.state === 'object' &&
		value.state !== null
	);
}
