import { describe, expect, it } from 'vitest';
import { loc, makeTestHarness } from '@/store/__tests__/makeTestHarness';
import { settle } from '@/store/__tests__/settle';
import { setLocation } from '@/store/router/router.actions';
import { appLoaded } from '../app.actions';
import { listener } from '../app.listener';

describe('the app is loaded', () => {
	it('the first location dispatches appLoaded', async () => {
		const { store, dispatched } = makeTestHarness(listener);

		store.dispatch(setLocation({ location: loc('/') }));
		await settle();

		expect(store.getState().app.loaded).toBe(true);
		expect(dispatched.filter(appLoaded.match)).toHaveLength(1);
	});

	it('a later location dispatches nothing', async () => {
		const { store, dispatched } = makeTestHarness(listener);

		store.dispatch(setLocation({ location: loc('/') }));
		await settle();
		store.dispatch(setLocation({ location: loc('/devices') }));
		await settle();

		expect(dispatched.filter(appLoaded.match)).toHaveLength(1);
	});
});
