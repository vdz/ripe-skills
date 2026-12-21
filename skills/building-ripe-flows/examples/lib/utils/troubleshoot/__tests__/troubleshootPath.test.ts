import { describe, expect, it } from 'vitest';
import type { FlowInstance } from '@/store/flows/types';
import { matchTroubleshootPath, troubleshootPath } from '../troubleshootPath';

const STEPS = ['one', 'two', 'three'];
const flowOn = (patch: Partial<FlowInstance>): FlowInstance => ({ status: 'active', steps: STEPS, currentStep: 'two', data: {}, entity: null, ...patch });

describe('troubleshootPath: a journey with no entity', () => {
	it('troubleshoot has no entity', () => {
		expect(matchTroubleshootPath('/troubleshoot/two', STEPS)).toEqual({ entry: false, step: 'two', entity: null });
		expect(matchTroubleshootPath('/devices', STEPS)).toBeNull();
		expect(troubleshootPath(flowOn({}))).toBe('/troubleshoot/two');
	});
});
