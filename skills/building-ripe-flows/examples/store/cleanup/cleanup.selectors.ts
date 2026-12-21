import { createSelector } from '@reduxjs/toolkit';
import { selectStepData } from '@/store/flows/flows.selectors';
import type { RootState } from '@/store';
import { CLEANUP_FLOW_ID, CLEANUP_TARGETS, STEP } from './types';
import type { CleanupOption } from './types';

const stepData = (state: RootState, step: string) => selectStepData(state, CLEANUP_FLOW_ID, step);

const selectRawTargets = (state: RootState): unknown => stepData(state, STEP.select).targets;

/** What the user chose to clean. It builds a new array, so it is memoised. */
export const selectCleanupTargets = createSelector([selectRawTargets], (targets): string[] =>
	Array.isArray(targets) ? targets.filter((target): target is string => typeof target === 'string') : [],
);

/** Each target that a cleanup can remove, with whether the user chose it. The select step shows one button for each. */
export const selectCleanupOptions = createSelector([selectCleanupTargets], (targets): CleanupOption[] =>
	CLEANUP_TARGETS.map((target) => ({ target, selected: targets.includes(target) })),
);

export const selectCleanupFreedGB = (state: RootState): number | null => {
	const value = stepData(state, STEP.cleaning).freedGB;
	return typeof value === 'number' ? value : null;
};

export const selectCleanupFailed = (state: RootState): boolean => stepData(state, STEP.cleaning).failed === true;
