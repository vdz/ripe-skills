import { describe, expect, it } from 'vitest';
import { loc } from '@/store/__tests__/makeTestHarness';
import { setLocation } from '../router.actions';
import { routerReducer } from '../router.reducer';

describe('routerReducer', () => {
	it('starts with no location', () => {
		expect(routerReducer(undefined, { type: 'unknown' })).toEqual({ location: null });
	});

	it('setLocation stores the location of the payload', () => {
		const location = loc('/devices', '?q=red');

		expect(routerReducer(undefined, setLocation({ location })).location).toEqual(location);
	});
});
