import { describe, expect, it } from 'vitest';
import { entriesBackTo, isJourneyEntry, journeyBehind, journeyTrail, startEntry, stepEntry } from '@/lib/utils/journeyHistory';
import { journeyPath, matchJourneyPath } from '@/lib/utils/journeyPath';
import type { FlowInstance } from '@/store/flows/types';

const STEPS = ['one', 'two', 'three'];
const flowOn = (patch: Partial<FlowInstance>): FlowInstance => ({ status: 'active', steps: STEPS, currentStep: 'two', data: {}, entity: null, ...patch });

describe('journeyPath: the one address format', () => {
	it.each([
		['/wizard', { entry: true, step: null, entity: null }],
		['/wizard/', { entry: true, step: null, entity: null }],
		['/wizard/two', { entry: false, step: 'two', entity: null }],
		['/wizard/two/', { entry: false, step: 'two', entity: null }],
		['/wizard/result', { entry: false, step: null, entity: null }],
		['/wizard/nothing', { entry: false, step: null, entity: null }],
		['/wizardry', null],
		['/settings', null],
		['/', null],
	])('matchJourneyPath reads %s', (pathname, match) => {
		expect(matchJourneyPath('/wizard', pathname, STEPS)).toEqual(match);
	});

	it('matchJourneyPath carries the entity it is given', () => {
		expect(matchJourneyPath('/items/7/wizard', '/items/7/wizard/one', STEPS, '7')).toEqual({ entry: false, step: 'one', entity: '7' });
	});

	it.each([
		[{ status: 'active' }, '/wizard/two'],
		[{ status: 'completed' }, '/wizard/result'],
		[{ status: 'cancelled' }, '/wizard/cancelled'],
		[{ status: 'idle', currentStep: null }, '/wizard'],
	] as const)('journeyPath writes the address of a flow that is %j', (patch, pathname) => {
		expect(journeyPath('/wizard', flowOn(patch))).toBe(pathname);
	});
});

describe('journeyHistory: the record on every entry', () => {
	it('an entry with no record has an empty trail and nothing behind', () => {
		for (const state of [null, undefined, 'text', { other: 1 }, { trail: 'one' }]) {
			expect([isJourneyEntry(state), journeyTrail(state), journeyBehind(state)]).toEqual([false, [], false]);
		}
	});

	it('startEntry is the record of the first entry', () => {
		expect(startEntry(true)).toEqual({ trail: [], behind: true });
		expect(startEntry(false)).toEqual({ trail: [], behind: false });
	});

	it('stepEntry adds the step just left to the trail and keeps the flag', () => {
		expect(stepEntry({ trail: ['one'], behind: true }, 'two')).toEqual({ trail: ['one', 'two'], behind: true });
		expect(stepEntry(null, 'one')).toEqual({ trail: ['one'], behind: false });
	});

	it.each([
		[['one', 'two'], 'two', 1],
		[['one', 'two'], 'one', 2],
		[['one', 'two', 'one'], 'one', 1],
		[['one', 'two'], 'three', 0],
		[[], 'one', 0],
	])('entriesBackTo: with %j behind, the nearest entry that shows %s is %i back', (trail, step, back) => {
		expect(entriesBackTo({ trail, behind: false }, step)).toBe(back);
	});
});
