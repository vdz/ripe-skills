import { describe, expect, it } from 'vitest';
import { makeTestHarness } from '@/store/__tests__/makeTestHarness';
import {
	selectCurrentStep,
	selectFlow,
	selectFlowStatus,
	selectIsCurrentStep,
	selectStepCount,
	selectStepData,
	selectStepIndex,
} from '../flows.selectors';
import type { FlowsState } from '../types';

const flows: FlowsState = {
	items: ['wizard'],
	byId: { wizard: { status: 'active', steps: ['one', 'two', 'three'], currentStep: 'two', data: { one: { name: 'Ada' } }, entity: null } },
};

const stateOf = () => makeTestHarness([], { preloadedState: { flows } }).store.getState();

describe('flow selectors', () => {
	it('read a declared flow', () => {
		const state = stateOf();

		expect(selectFlow(state, 'wizard')).toBe(state.flows.byId.wizard);
		expect(selectCurrentStep(state, 'wizard')).toBe('two');
		expect(selectFlowStatus(state, 'wizard')).toBe('active');
		expect(selectIsCurrentStep(state, 'wizard', 'two')).toBe(true);
		expect(selectIsCurrentStep(state, 'wizard', 'one')).toBe(false);
		expect(selectStepData(state, 'wizard', 'one')).toEqual({ name: 'Ada' });
		expect(selectStepIndex(state, 'wizard')).toBe(1);
		expect(selectStepCount(state, 'wizard')).toBe(3);
	});

	it('return the same empty object for a step with no data, so a component does not render again', () => {
		const state = stateOf();

		expect(selectStepData(state, 'wizard', 'three')).toEqual({});
		expect(selectStepData(state, 'wizard', 'three')).toBe(selectStepData(state, 'wizard', 'two'));
	});

	it('answer for a flow that is not declared', () => {
		const state = stateOf();

		expect(selectFlow(state, 'ghost')).toBeUndefined();
		expect(selectCurrentStep(state, 'ghost')).toBeNull();
		expect(selectFlowStatus(state, 'ghost')).toBe('idle');
		expect(selectIsCurrentStep(state, 'ghost', 'one')).toBe(false);
		expect(selectStepData(state, 'ghost', 'one')).toEqual({});
		expect(selectStepIndex(state, 'ghost')).toBe(-1);
		expect(selectStepCount(state, 'ghost')).toBe(0);
	});
});
