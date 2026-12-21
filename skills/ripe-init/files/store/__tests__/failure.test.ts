import { describe, expect, it } from 'vitest';
import { createAction } from '@reduxjs/toolkit';
import { FAILURE_KINDS, THROWN, isFailureAction, thrownFailure } from '@/store/failure';
import type { FailurePayload } from '@/store/failure';

const somethingFailed = createAction<FailurePayload>('test/somethingFailed');
const somethingHappened = createAction<{ id: string }>('test/somethingHappened');

describe('a caught exception as a failure', () => {
	it('is recorded under the reason thrown, with the message of the exception', () => {
		expect(thrownFailure('products/fetchProducts', new Error('http 500'))).toEqual({
			kind: FAILURE_KINDS.failure,
			where: 'products/fetchProducts',
			reason: THROWN,
			message: 'http 500',
		});
	});

	it('a thrown value that is not an Error is kept as text', () => {
		expect(thrownFailure('session/boot', 'no session').message).toBe('no session');
	});
});

describe('which actions are failure actions', () => {
	it('an action whose payload carries a failure, whatever its type', () => {
		const failure = { kind: FAILURE_KINDS.failure, where: 'products/fetchProducts', reason: 'timeout' };
		expect(isFailureAction(somethingFailed({ failure }))).toBe(true);
		expect(isFailureAction({ type: 'any/type', payload: { failure, id: 'p1' } })).toBe(true);
	});

	it('an unexpected state is a failure action too', () => {
		const failure = { kind: FAILURE_KINDS.unexpected, where: 'flows/checkout', reason: 'noActiveCart' };
		expect(isFailureAction(somethingFailed({ failure }))).toBe(true);
	});

	it('an action with no failure in its payload is not one', () => {
		expect(isFailureAction(somethingHappened({ id: 'p1' }))).toBe(false);
		expect(isFailureAction({ type: 'any/type' })).toBe(false);
		expect(isFailureAction({ type: 'any/type', payload: null })).toBe(false);
	});

	it('a payload whose failure does not have the shape is not one', () => {
		expect(isFailureAction({ type: 'any/type', payload: { failure: true } })).toBe(false);
		expect(isFailureAction({ type: 'any/type', payload: { failure: { kind: 'other', where: 'a/b', reason: 'x' } } })).toBe(false);
		expect(isFailureAction({ type: 'any/type', payload: { failure: { kind: FAILURE_KINDS.failure, where: 'a/b' } } })).toBe(false);
	});
});
