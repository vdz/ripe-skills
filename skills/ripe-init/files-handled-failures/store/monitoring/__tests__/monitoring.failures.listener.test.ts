import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createAction } from '@reduxjs/toolkit';
import { reportFailure, reportUnexpected } from '@/shared/api/monitoring';
import { makeTestHarness } from '@/store/__tests__/makeTestHarness';
import { settle } from '@/store/__tests__/settle';
import { FAILURE_KINDS } from '@/store/failure';
import type { Failure, FailurePayload } from '@/store/failure';
import { listener } from '../monitoring.failures.listener';

vi.mock('@/shared/api/monitoring', () => ({ reportError: vi.fn(), reportFailure: vi.fn(), reportUnexpected: vi.fn() }));

beforeEach(() => vi.clearAllMocks());

// A test-local action stands in for any branch's failure action: the listener matches the payload, not the type.
const somethingFailed = createAction<FailurePayload>('test/somethingFailed');
const somethingHappened = createAction<{ reason: string }>('test/somethingHappened');

function failure(reason: string, more: Partial<Failure> = {}): FailurePayload {
	return { failure: { kind: FAILURE_KINDS.failure, where: 'products/fetchProducts', reason, ...more } };
}

describe('reporting failure actions', () => {
	it('reports a failure, grouped by where and reason, with its message and status in the details', async () => {
		const { store } = makeTestHarness(listener);

		store.dispatch(somethingFailed(failure('timeout', { message: 'http 504', status: '504', details: { attempt: 2 } })));
		await settle();

		expect(reportFailure).toHaveBeenCalledTimes(1);
		expect(reportFailure).toHaveBeenCalledWith('products/fetchProducts', 'timeout', { attempt: 2, message: 'http 504', status: '504' });
	});

	it('reports an unexpected state as unexpected', async () => {
		const { store } = makeTestHarness(listener);

		store.dispatch(somethingFailed(failure('noActiveCart', { kind: FAILURE_KINDS.unexpected })));
		await settle();

		expect(reportUnexpected).toHaveBeenCalledWith('products/fetchProducts', 'noActiveCart', expect.anything());
		expect(reportFailure).not.toHaveBeenCalled();
	});

	it('does not report an expected outcome', async () => {
		const { store } = makeTestHarness(listener);

		store.dispatch(somethingFailed(failure('cancelled')));
		store.dispatch(somethingFailed(failure('timeout')));
		await settle();

		expect(reportFailure).toHaveBeenCalledTimes(1);
		expect(reportFailure).toHaveBeenCalledWith('products/fetchProducts', 'timeout', expect.anything());
	});

	it('an action with no failure in its payload reports nothing', async () => {
		const { store } = makeTestHarness(listener);

		store.dispatch(somethingHappened({ reason: 'timeout' }));
		await settle();

		expect(reportFailure).not.toHaveBeenCalled();
		expect(reportUnexpected).not.toHaveBeenCalled();
	});
});
