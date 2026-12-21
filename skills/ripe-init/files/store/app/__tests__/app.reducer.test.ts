import { describe, expect, it } from 'vitest';
import { appLoaded, appStarted } from '../app.actions';
import { appReducer, initialState } from '../app.reducer';

describe('appReducer', () => {
	it('starts as not loaded', () => {
		expect(appReducer(undefined, { type: 'unknown' })).toEqual({ loaded: false });
	});

	it('appLoaded stores that the app is loaded', () => {
		expect(appReducer(initialState, appLoaded()).loaded).toBe(true);
	});

	it('appStarted changes nothing: it is a trigger for listeners', () => {
		expect(appReducer(initialState, appStarted())).toBe(initialState);
	});
});
