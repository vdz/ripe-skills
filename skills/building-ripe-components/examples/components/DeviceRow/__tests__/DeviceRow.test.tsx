// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { Provider } from 'react-redux';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { DeviceRow } from '@/components/DeviceRow';
import { initialState as clock } from '@/store/clock/clock.reducer';
import { makeTestHarness } from '@/store/__tests__/makeTestHarness';
import { initialState } from '@/store/devices/devices.reducer';
import type { Device, DevicesState } from '@/store/devices/types';
import { LOADING_STATES } from '@/store/types';

afterEach(cleanup);

const phone: Device = { id: 'd1', name: 'Phone', model: 'P9' };

/** The row of `id` on the page at `/devices`, over a store in which the clock says `now` and the devices branch is as `devices` says. */
function show(id: string, now: number, devices: Partial<DevicesState> = {}): void {
	const preloadedState = {
		clock: { ...clock, now },
		devices: { ...initialState, status: LOADING_STATES.loaded, items: ['d1'], byId: { d1: phone }, filteredItems: ['d1'], ...devices },
	};
	const harness = makeTestHarness([], { preloadedState });
	render(
		<Provider store={harness.store}>
			<MemoryRouter initialEntries={['/devices']}>
				<Routes>
					<Route path="devices" element={<DeviceRow id={id} />} />
				</Routes>
			</MemoryRouter>
		</Provider>,
	);
}

describe('DeviceRow', () => {
	it('shows the name and the model of the device', () => {
		show('d1', 0);

		expect(screen.getByTestId('device-row-d1-name')).toHaveTextContent('Phone');
		expect(screen.getByTestId('device-row-d1-model')).toHaveTextContent('P9');
	});

	it('links to the page of the device', () => {
		show('d1', 0);

		expect(screen.getByTestId('device-row-d1')).toHaveAttribute('href', '/devices/d1');
	});

	it('marks the device online while the server saw it in the last minute', () => {
		show('d1', 40_000, { lastSeenById: { d1: 10_000 } });

		expect(screen.getByTestId('device-row-d1-dot')).toHaveAttribute('data-online', 'true');
	});

	it('marks the device offline when the server did not see it', () => {
		show('d1', 40_000);

		expect(screen.getByTestId('device-row-d1-dot')).toHaveAttribute('data-online', 'false');
	});

	it('sets on the dot how long ago the server saw the device', () => {
		show('d1', 40_000, { lastSeenById: { d1: 10_000 } });

		expect(screen.getByTestId('device-row-d1-dot').style.getPropertyValue('--_seen')).toBe('0.5');
	});

	it('shows nothing for an id that the list does not have', () => {
		show('d9', 0);

		expect(screen.queryByTestId('device-row-d9')).not.toBeInTheDocument();
	});
});
