import type { RootState } from '@/store/store';

export interface StateRestorePayload {
	/** The saved state, by branch. Empty when there is nothing to restore. */
	state: Partial<RootState>;
	/** The time of the save, in ms, or null when there is nothing to restore. */
	savedAt: number | null;
}
