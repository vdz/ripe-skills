import { describe, expect, it } from 'vitest';
import type { FlowsState } from '@/store/flows/types';
import { restoreFlows } from '../restoreFlows';

const declared: FlowsState = {
	items: ['capture', 'cleanup'],
	byId: {
		capture: { status: 'idle', steps: ['intro', 'cameraPermission', 'photo', 'confirm'], currentStep: null, data: {}, entity: null },
		cleanup: { status: 'idle', steps: ['select', 'cleaning', 'summary'], currentStep: null, data: {}, entity: null },
	},
};

const capture = (saved: unknown) => restoreFlows(declared, { capture: saved }).byId.capture;

describe('restoreFlows', () => {
	it('a run in progress comes back on its step, with its data and its entity', () => {
		const saved = { status: 'active', steps: ['intro', 'photo'], currentStep: 'photo', data: { intro: { read: true } }, entity: 'd1' };

		expect(capture(saved)).toEqual({ ...declared.byId.capture, status: 'active', currentStep: 'photo', data: { intro: { read: true } }, entity: 'd1' });
	});

	it('the steps come from the declaration, never from the save', () => {
		const saved = { status: 'active', steps: ['intro', 'old', 'photo'], currentStep: 'photo', data: {}, entity: null };

		expect(capture(saved).steps).toEqual(declared.byId.capture.steps);
	});

	it('a completed run comes back completed, so the result page survives a refresh', () => {
		const saved = { status: 'completed', currentStep: 'confirm', data: { photo: { photoId: 'p1' } }, entity: 'd1' };

		expect(capture(saved)).toMatchObject({ status: 'completed', currentStep: 'confirm', data: { photo: { photoId: 'p1' } } });
	});

	it.each([
		['a cancelled run', { status: 'cancelled', currentStep: 'photo', data: {}, entity: null }],
		['an idle flow', { status: 'idle', currentStep: null, data: {}, entity: null }],
		['a run on a step that is no longer declared', { status: 'active', currentStep: 'selfie', data: {}, entity: null }],
		['a run with no step', { status: 'active', currentStep: null, data: {}, entity: null }],
		['a value that is not a record', 'active'],
		['an array', ['active']],
		['null', null],
	])('%s is dropped: the flow starts as declared', (_name, saved) => {
		expect(capture(saved)).toEqual(declared.byId.capture);
	});

	it('data of a step that is no longer declared is dropped, and data that is not a record is dropped', () => {
		const saved = { status: 'active', currentStep: 'photo', data: { intro: { read: true }, selfie: { taken: true }, confirm: 'yes' }, entity: null };

		expect(capture(saved).data).toEqual({ intro: { read: true } });
	});

	it('an entity that is not a string is null', () => {
		expect(capture({ status: 'active', currentStep: 'intro', data: {}, entity: 7 }).entity).toBeNull();
	});

	it('a flow with no saved run starts as declared, and a saved flow that is not declared is ignored', () => {
		const restored = restoreFlows(declared, { capture: { status: 'active', currentStep: 'intro' }, gone: { status: 'active', currentStep: 'a' } });

		expect(restored.byId.cleanup).toEqual(declared.byId.cleanup);
		expect(restored.items).toEqual(declared.items);
		expect(Object.keys(restored.byId)).toEqual(['capture', 'cleanup']);
	});

	it.each([[undefined], [null], ['text'], [[1, 2]]])('a save that is not a record (%s) gives the declared flows', (saved) => {
		expect(restoreFlows(declared, saved)).toBe(declared);
	});
});
