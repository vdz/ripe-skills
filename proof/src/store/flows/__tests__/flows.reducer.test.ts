import { describe, expect, it } from 'vitest';
import { flowBack, flowCancel, flowDone, flowGoto, flowNext, flowSetCurrent, flowStart, setStepData } from '../flows.actions';
import { flowsReducer } from '../flows.reducer';
import type { FlowsState } from '../types';

/** A state the tests own, so they do not depend on the journeys an app declares. */
function declared(): FlowsState {
	return {
		items: ['wizard'],
		byId: { wizard: { status: 'idle', steps: ['one', 'two', 'three'], currentStep: null, data: {}, entity: null } },
	};
}

function onStepTwo(): FlowsState {
	const state = declared();
	state.byId.wizard = { status: 'active', steps: ['one', 'two', 'three'], currentStep: 'two', data: { one: { name: 'Ada' } }, entity: null };
	return state;
}

describe('flowsReducer', () => {
	it('declares every journey idle, with no step and no data', () => {
		const state = flowsReducer(undefined, { type: '@@init' });

		expect(state.items).toEqual(Object.keys(state.byId));
		for (const id of state.items) {
			expect(state.byId[id]).toMatchObject({ status: 'idle', currentStep: null, data: {}, entity: null });
			expect(state.byId[id].steps.length).toBeGreaterThan(0);
		}
	});

	it('flowStart makes the flow active on its first step with empty data', () => {
		const state = flowsReducer(onStepTwo(), flowStart({ flowId: 'wizard' }));

		expect(state.byId.wizard).toEqual({ status: 'active', steps: ['one', 'two', 'three'], currentStep: 'one', data: {}, entity: null });
	});

	it('flowStart on a finished flow starts it again', () => {
		const finished = flowsReducer(onStepTwo(), flowDone({ flowId: 'wizard' }));

		const state = flowsReducer(finished, flowStart({ flowId: 'wizard' }));

		expect(state.byId.wizard).toMatchObject({ status: 'active', currentStep: 'one', data: {}, entity: null });
	});

	it('flowSetCurrent moves the current step', () => {
		const state = flowsReducer(onStepTwo(), flowSetCurrent({ flowId: 'wizard', step: 'three' }));

		expect(state.byId.wizard.currentStep).toBe('three');
	});

	it('flowSetCurrent to a step that is not declared changes nothing', () => {
		const before = onStepTwo();

		expect(flowsReducer(before, flowSetCurrent({ flowId: 'wizard', step: 'nowhere' }))).toBe(before);
	});

	it('setStepData merges the patch into the named step and leaves the other steps alone', () => {
		const first = flowsReducer(onStepTwo(), setStepData({ flowId: 'wizard', step: 'two', patch: { size: 3 } }));
		const second = flowsReducer(first, setStepData({ flowId: 'wizard', step: 'two', patch: { colour: 'red' } }));

		expect(second.byId.wizard.data).toEqual({ one: { name: 'Ada' }, two: { size: 3, colour: 'red' } });
	});

	it('setStepData writes the step it names, not the current step', () => {
		const state = flowsReducer(onStepTwo(), setStepData({ flowId: 'wizard', step: 'three', patch: { ready: true } }));

		expect(state.byId.wizard.data.three).toEqual({ ready: true });
		expect(state.byId.wizard.data.two).toBeUndefined();
	});

	it('flowDone and flowCancel change the status and keep the step and the data', () => {
		const done = flowsReducer(onStepTwo(), flowDone({ flowId: 'wizard' }));
		const cancelled = flowsReducer(onStepTwo(), flowCancel({ flowId: 'wizard' }));

		expect(done.byId.wizard).toMatchObject({ status: 'completed', currentStep: 'two', data: { one: { name: 'Ada' } }, entity: null });
		expect(cancelled.byId.wizard).toMatchObject({ status: 'cancelled', currentStep: 'two', data: { one: { name: 'Ada' } }, entity: null });
	});

	it('the three requests change nothing: a brain listener decides them', () => {
		const before = onStepTwo();

		expect(flowsReducer(before, flowNext({ flowId: 'wizard' }))).toBe(before);
		expect(flowsReducer(before, flowBack({ flowId: 'wizard' }))).toBe(before);
		expect(flowsReducer(before, flowGoto({ flowId: 'wizard', step: 'one' }))).toBe(before);
	});

	it('an action for a flow that is not declared changes nothing', () => {
		const before = onStepTwo();

		for (const action of [
			flowStart({ flowId: 'ghost' }),
			flowSetCurrent({ flowId: 'ghost', step: 'one' }),
			setStepData({ flowId: 'ghost', step: 'one', patch: { a: 1 } }),
			flowDone({ flowId: 'ghost' }),
			flowCancel({ flowId: 'ghost' }),
		]) {
			expect(flowsReducer(before, action)).toBe(before);
		}
	});
});
