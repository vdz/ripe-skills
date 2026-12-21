// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { Provider } from 'react-redux';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { DevicesPage } from '@/components/DevicesPage';
import { makeTestHarness } from '@/store/__tests__/makeTestHarness';
import type { TestHarness } from '@/store/__tests__/makeTestHarness';
import { fetchDevices, searchChanged } from '@/store/devices/devices.actions';
import { initialState } from '@/store/devices/devices.reducer';
import type { Device, DevicesState } from '@/store/devices/types';
import { LOADING_STATES } from '@/store/types';

afterEach(cleanup);

const phone: Device = { id: 'd1', name: 'Phone', model: 'P9' };
const tablet: Device = { id: 'd2', name: 'Tablet', model: 'T3' };
const loaded: Partial<DevicesState> = { status: LOADING_STATES.loaded, items: ['d1', 'd2'], byId: { d1: phone, d2: tablet }, filteredItems: ['d1', 'd2'] };

/** The page at `/devices` over a store in which the devices branch is as `devices` says. No listener runs: a test reads what a tap dispatches. */
function show(devices: Partial<DevicesState>): TestHarness {
	const harness = makeTestHarness([], { preloadedState: { devices: { ...initialState, ...devices } } });
	render(
		<Provider store={harness.store}>
			<MemoryRouter initialEntries={['/devices']}>
				<Routes>
					<Route path="devices" element={<DevicesPage />} />
				</Routes>
			</MemoryRouter>
		</Provider>,
	);
	return harness;
}

describe('DevicesPage', () => {
	it('shows that the list loads before the first list comes', () => {
		show({ status: LOADING_STATES.loading });

		expect(screen.getByTestId('devices-page-loading')).toHaveTextContent('Loading your devices…');
		expect(screen.queryByTestId('devices-page')).not.toBeInTheDocument();
	});

	it('shows that the user has no device', () => {
		show({ status: LOADING_STATES.loaded });

		expect(screen.getByTestId('devices-page-empty')).toHaveTextContent('You have no devices yet.');
	});

	it('shows that the list did not come, with a way to try again', () => {
		show({ status: LOADING_STATES.error });

		expect(screen.getByTestId('devices-page-failed-message')).toHaveTextContent('Your devices did not load.');
		expect(screen.getByTestId('devices-page-retry')).toBeInTheDocument();
	});

	it('"Try again" dispatches one fetchDevices', () => {
		const harness = show({ status: LOADING_STATES.error });

		fireEvent.click(screen.getByTestId('devices-page-retry'));

		expect(harness.dispatched).toEqual([fetchDevices()]);
	});

	it('shows one row for each device that the filter keeps, in the order of the list', () => {
		show({ ...loaded, filteredItems: ['d2', 'd1'] });

		const rows = Array.from(screen.getByTestId('devices-page-list').querySelectorAll('a'), (row) => row.getAttribute('data-testid'));
		expect(rows).toEqual(['device-row-d2', 'device-row-d1']);
	});

	it('shows no row for a device that the filter hides', () => {
		show({ ...loaded, filteredItems: ['d1'] });

		expect(screen.getByTestId('device-row-d1')).toBeInTheDocument();
		expect(screen.queryByTestId('device-row-d2')).not.toBeInTheDocument();
	});

	it('shows the search text of the store', () => {
		show({ ...loaded, search: 'pho' });

		expect(screen.getByTestId('devices-page-search')).toHaveValue('pho');
	});

	it('typing in the search field dispatches one searchChanged with the whole text', () => {
		const harness = show({ ...loaded, search: 'pho' });

		fireEvent.change(screen.getByTestId('devices-page-search'), { target: { value: 'phon' } });

		expect(harness.dispatched).toEqual([searchChanged({ text: 'phon' })]);
	});

	it('keeps the search field and says so when no device matches', () => {
		show({ status: LOADING_STATES.loaded, search: 'watch' });

		expect(screen.getByTestId('devices-page-search')).toHaveValue('watch');
		expect(screen.getByTestId('devices-page-no-match')).toHaveTextContent('No device matches.');
	});

	it('shows no "no match" message while a device matches', () => {
		show(loaded);

		expect(screen.queryByTestId('devices-page-no-match')).not.toBeInTheDocument();
	});
});
