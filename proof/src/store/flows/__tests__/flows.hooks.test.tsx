// @vitest-environment jsdom
import type { ReactNode } from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { act, cleanup, renderHook } from '@testing-library/react';
import { Provider } from 'react-redux';
import { makeTestHarness } from '@/store/__tests__/makeTestHarness';
import type { TestHarness } from '@/store/__tests__/makeTestHarness';
import { useFlow, useFlowStep } from '../flows.hooks';
import type { FlowsState } from '../types';

afterEach(cleanup);

const flows = (currentStep: string): FlowsState => ({
	items: ['wizard'],
	byId: { wizard: { status: 'active', steps: ['one', 'two', 'three'], currentStep, data: { two: { size: 3 } }, entity: null } },
});

function setup(currentStep: string) {
	const harness = makeTestHarness([], { preloadedState: { flows: flows(currentStep) } });
	const wrapper = ({ children }: { children: ReactNode }) => <Provider store={harness.store}>{children}</Provider>;
	return { harness, wrapper };
}

const sent = (harness: TestHarness) => harness.dispatched.map(({ type, ...rest }) => ({ type, ...rest }));

describe('useFlow', () => {
	it.each([
		['one', 0, true, false],
		['two', 1, false, false],
		['three', 2, false, true],
	])('on %s: index %i, first %s, last %s', (step, index, isFirst, isLast) => {
		const { wrapper } = setup(step);

		const { result } = renderHook(() => useFlow('wizard'), { wrapper });

		expect(result.current).toMatchObject({ currentStep: step, status: 'active', stepIndex: index, total: 3, isFirst, isLast });
	});

	it('dispatches one action for each request', () => {
		const { harness, wrapper } = setup('two');
		const { result } = renderHook(() => useFlow('wizard'), { wrapper });

		act(() => {
			result.current.next();
			result.current.back();
			result.current.cancel();
			result.current.start();
		});

		expect(sent(harness)).toEqual([
			{ type: 'flows/next', payload: { flowId: 'wizard' } },
			{ type: 'flows/back', payload: { flowId: 'wizard' } },
			{ type: 'flows/cancel', payload: { flowId: 'wizard' } },
			{ type: 'flows/start', payload: { flowId: 'wizard' } },
		]);
	});
});

describe('useFlowStep', () => {
	it('says whether the step is the current one and gives its data', () => {
		const { wrapper } = setup('two');

		const two = renderHook(() => useFlowStep('wizard', 'two'), { wrapper });
		const one = renderHook(() => useFlowStep('wizard', 'one'), { wrapper });

		expect(two.result.current).toMatchObject({ isActive: true, data: { size: 3 } });
		expect(one.result.current).toMatchObject({ isActive: false, data: {} });
	});

	it('setData writes the step the hook was given', () => {
		const { harness, wrapper } = setup('two');
		const { result } = renderHook(() => useFlowStep('wizard', 'two'), { wrapper });

		act(() => {
			result.current.setData({ colour: 'red' });
		});

		expect(harness.store.getState().flows.byId.wizard.data.two).toEqual({ size: 3, colour: 'red' });
		expect(sent(harness)).toEqual([{ type: 'flows/setStepData', payload: { flowId: 'wizard', step: 'two', patch: { colour: 'red' } } }]);
	});
});
