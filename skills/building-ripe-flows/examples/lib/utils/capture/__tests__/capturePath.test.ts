import { describe, expect, it } from 'vitest';
import type { FlowInstance } from '@/store/flows/types';
import { capturePath, matchCapturePath } from '../capturePath';

const STEPS = ['one', 'two', 'three'];
const flowOn = (patch: Partial<FlowInstance>): FlowInstance => ({ status: 'active', steps: STEPS, currentStep: 'two', data: {}, entity: null, ...patch });

describe('capturePath: a journey about one device', () => {
	it.each([
		['/devices/d1/capture', { entry: true, step: null, entity: 'd1' }],
		['/devices/d1/capture/two', { entry: false, step: 'two', entity: 'd1' }],
		['/devices/d1/capture/nothing', { entry: false, step: null, entity: 'd1' }],
		['/devices/d1', null],
		['/devices/d1/capturing', null],
		['/devices//capture', null],
	])('matchCapturePath reads %s', (pathname, match) => {
		expect(matchCapturePath(pathname, STEPS)).toEqual(match);
	});

	it('capturePath writes the device of the run into every address', () => {
		expect(capturePath(flowOn({ entity: 'd1' }))).toBe('/devices/d1/capture/two');
		expect(capturePath(flowOn({ entity: 'd1', status: 'completed' }))).toBe('/devices/d1/capture/result');
	});
});
