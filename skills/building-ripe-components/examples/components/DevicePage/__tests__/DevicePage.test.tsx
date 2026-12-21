// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { Provider } from 'react-redux';
import { MemoryRouter } from 'react-router-dom';
import { DevicePage } from '@/components/DevicePage';
import { openModal } from '@/lib/modules/modal';
import { makeTestHarness } from '@/store/__tests__/makeTestHarness';
import type { TestHarness } from '@/store/__tests__/makeTestHarness';
import { initialState } from '@/store/devices/devices.reducer';
import type { Device, DevicesState } from '@/store/devices/types';
import { LOADING_STATES } from '@/store/types';
import { renameDialogRequested } from '@/store/ui/ui.actions';
import { initialState as ui } from '@/store/ui/ui.reducer';
import type { UiState } from '@/store/ui/types';

// jsdom has no modal dialog: the module that opens one is the service that the dialog attaches to its element
vi.mock('@/lib/modules/modal', () => ({ openModal: vi.fn() }));

beforeEach(() => {
	vi.mocked(openModal).mockReset();
	vi.mocked(openModal).mockReturnValue(() => undefined);
});
afterEach(cleanup);

const phone: Device = { id: 'd1', name: 'Phone', model: 'P9' };

/** The page of the device `d1` over a store in which the devices and ui branches are as given. No listener runs: a test reads what a tap dispatches. */
function show(devices: Partial<DevicesState>, dialogs: UiState['dialogs'] = ui.dialogs): TestHarness {
	const preloadedState = {
		devices: { ...initialState, status: LOADING_STATES.loaded, items: ['d1'], byId: { d1: phone }, selectedId: 'd1', ...devices },
		ui: { ...ui, dialogs },
	};
	const harness = makeTestHarness([], { preloadedState });
	render(
		<Provider store={harness.store}>
			<MemoryRouter initialEntries={['/devices/d1']}>
				<DevicePage />
			</MemoryRouter>
		</Provider>,
	);
	return harness;
}

describe('DevicePage', () => {
	it('shows that the device loads while the list does not have it', () => {
		show({ status: LOADING_STATES.loading, items: [], byId: {} });

		expect(screen.getByTestId('device-page-missing')).toHaveTextContent('Loading the device…');
		expect(screen.queryByTestId('device-page')).not.toBeInTheDocument();
	});

	it('shows the name and the model of the device that the address names', () => {
		show({});

		expect(screen.getByTestId('device-page-name')).toHaveTextContent('Phone');
		expect(screen.getByTestId('device-page-model')).toHaveTextContent('P9');
	});

	it('"Rename" dispatches one renameDialogRequested for the device', () => {
		const harness = show({});

		fireEvent.click(screen.getByTestId('device-page-rename'));

		expect(harness.dispatched).toEqual([renameDialogRequested({ deviceId: 'd1' })]);
	});

	it('says so when another device has the new name', () => {
		show({ renameFailure: { id: 'd1', reason: 'nameTaken' } });

		expect(screen.getByTestId('device-page-name-taken')).toHaveTextContent('Another device has this name.');
		expect(screen.queryByTestId('device-page-rename-failed')).not.toBeInTheDocument();
	});

	it('says so when the rename call failed', () => {
		show({ renameFailure: { id: 'd1', reason: 'thrown' } });

		expect(screen.getByTestId('device-page-rename-failed')).toHaveTextContent('The rename did not go through.');
	});

	it('shows no failure of the rename of another device', () => {
		show({ renameFailure: { id: 'd2', reason: 'nameTaken' } });

		expect(screen.queryByTestId('device-page-name-taken')).not.toBeInTheDocument();
	});

	it('links back to the list', () => {
		show({});

		expect(screen.getByTestId('device-page-back')).toHaveAttribute('href', '/devices');
	});

	it('shows the rename dialog while the store says so', () => {
		show({}, { renameDevice: { show: true, deviceId: 'd1', draft: 'Phone' } });

		expect(screen.getByTestId('rename-dialog')).toBeInTheDocument();
	});

	it('shows no rename dialog while the store hides it', () => {
		show({});

		expect(screen.queryByTestId('rename-dialog')).not.toBeInTheDocument();
	});
});
