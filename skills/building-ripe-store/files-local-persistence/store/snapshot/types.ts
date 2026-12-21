import type { Failure } from '@/store/failure';
import type { RootState } from '@/store/store';

export interface StateRestorePayload {
	/** The saved state, by branch. Empty when there is nothing to restore. */
	state: Partial<RootState>;
	/** The time of the save, in ms, or null when there is nothing to restore. */
	savedAt: number | null;
	/** Why nothing was restored, when the read of the storage failed. The monitoring listener sees it on this action. */
	failure?: Failure;
}
