import type { RootState } from '@/store';

export const selectNow = (state: RootState) => state.clock.now;
export const selectTickMs = (state: RootState) => state.clock.tickMs;
