import { describe, expect, it } from 'vitest';
import { clockTicked } from '../clock.actions';
import { clockReducer, initialState } from '../clock.reducer';

describe('clockReducer', () => {
	it('starts with no time and a tick each second', () => {
		expect(clockReducer(undefined, { type: 'unknown' })).toEqual({ now: 0, tickMs: 1000 });
	});

	it('clockTicked stores the time of the payload', () => {
		expect(clockReducer(initialState, clockTicked({ now: 5000 })).now).toBe(5000);
	});
});
