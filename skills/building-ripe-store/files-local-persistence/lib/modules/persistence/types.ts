import type { UnknownAction } from '@reduxjs/toolkit';
import type { RootState } from '@/store/store';

declare global {
	/** The identity of this build. `define` in `vite.config.ts` gives it its value. */
	const __BUILD_ID__: string;
}

/** The one key of the storage that the app uses. */
export const SNAPSHOT_KEY = 'snapshot';

/** The value that the storage holds. */
export interface SavedSnapshot {
	/** The build that saved it. A different build does not read it. */
	buildId: string;
	/** The time of the save, in ms. */
	savedAt: number;
	/** The whole state of the store at that time. */
	state: RootState;
}

/** The store, as this module uses it: it reads the state, and it dispatches the failure of a save. */
export interface PersistedStore {
	getState: () => RootState;
	dispatch: (action: UnknownAction) => unknown;
}

export interface PersistenceOptions {
	/** The period of the timed save, in ms. With no period, the module saves only when the page goes out of view. */
	saveEveryMs?: number;
}
