import { afterEach, describe, expect, it, vi } from 'vitest';
import { createAction } from '@reduxjs/toolkit';
import { makeTestHarness } from './makeTestHarness';
import { settle } from './settle';

const exploded = createAction('test/exploded');

afterEach(() => {
	vi.restoreAllMocks();
});

describe('a throw no listener caught', () => {
	it('is reported once, with its stack, at the monitoring seam', async () => {
		const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
		const error = new Error('listener exploded');
		const { store } = makeTestHarness([
			{
				actionCreator: exploded,
				effect: () => {
					throw error;
				},
			},
		]);

		store.dispatch(exploded());
		await settle();

		expect(warn).toHaveBeenCalledTimes(1);
		expect(warn).toHaveBeenCalledWith(
			'[monitoring] error at store/listener: listener exploded',
			expect.objectContaining({ error, details: { raisedBy: 'effect' } }),
		);
	});
});
