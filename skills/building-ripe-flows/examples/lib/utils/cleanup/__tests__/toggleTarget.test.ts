import { describe, expect, it } from 'vitest';
import { toggleTarget } from '../toggleTarget';

describe('toggleTarget', () => {
	it('adds a target that is not in, at the end', () => {
		expect(toggleTarget(['cache'], 'logs')).toEqual(['cache', 'logs']);
	});

	it('removes a target that is in', () => {
		expect(toggleTarget(['cache', 'logs'], 'cache')).toEqual(['logs']);
	});

	it('works on an empty list', () => {
		expect(toggleTarget([], 'cache')).toEqual(['cache']);
	});

	it('returns a new array and leaves the input as it was', () => {
		const targets = ['cache'];

		expect(toggleTarget(targets, 'logs')).not.toBe(targets);
		expect(toggleTarget(targets, 'cache')).not.toBe(targets);
		expect(targets).toEqual(['cache']);
	});
});
