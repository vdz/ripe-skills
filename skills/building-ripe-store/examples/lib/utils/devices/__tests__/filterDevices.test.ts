import { describe, expect, it } from 'vitest';
import { filterDevices } from '../filterDevices';

const byId = { d1: { model: 'P9' }, d2: { model: 'T3' }, d3: { model: 'P9' } };

describe('filterDevices', () => {
	it('gives the ids of the devices of the model, in the same order', () => {
		expect(filterDevices(['d3', 'd2', 'd1'], byId, 'P9')).toEqual(['d3', 'd1']);
	});

	it('gives each id when no model is chosen', () => {
		expect(filterDevices(['d1', 'd2'], byId, null)).toEqual(['d1', 'd2']);
	});

	it('gives an empty list when no device is of the model', () => {
		expect(filterDevices(['d1', 'd2'], byId, 'X1')).toEqual([]);
	});

	it('leaves the input as it was', () => {
		const items = ['d1', 'd2'];
		filterDevices(items, byId, 'T3');
		expect(items).toEqual(['d1', 'd2']);
	});
});
