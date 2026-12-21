import { describe, expect, it } from 'vitest';
import { nextStep, prevStep, stepIndex, uniqueSteps } from '../flows.helpers';
import type { FlowInstance } from '../types';

const flowOn = (currentStep: string | null): FlowInstance => ({ status: 'active', steps: ['a', 'b', 'c'], currentStep, data: {}, entity: null });

describe('uniqueSteps', () => {
	it('returns the steps it was given', () => {
		expect(uniqueSteps(['a', 'b', 'c'])).toEqual(['a', 'b', 'c']);
	});

	it('throws when a step is declared twice, and names the step', () => {
		expect(() => uniqueSteps(['a', 'b', 'a'])).toThrow(/"a" is declared twice/);
	});
});

describe('stepIndex, nextStep, prevStep', () => {
	it.each([
		['a', 0, 'b', null],
		['b', 1, 'c', 'a'],
		['c', 2, null, 'b'],
	])('on %s: index %i, next %s, previous %s', (current, index, next, previous) => {
		const flow = flowOn(current);

		expect(stepIndex(flow)).toBe(index);
		expect(nextStep(flow)).toBe(next);
		expect(prevStep(flow)).toBe(previous);
	});

	it('before a start the index is -1, the next step is the first and there is no previous step', () => {
		const flow = flowOn(null);

		expect(stepIndex(flow)).toBe(-1);
		expect(nextStep(flow)).toBe('a');
		expect(prevStep(flow)).toBeNull();
	});
});
