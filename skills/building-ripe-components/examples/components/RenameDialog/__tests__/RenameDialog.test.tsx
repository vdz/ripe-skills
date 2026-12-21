// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { Provider } from 'react-redux';
import { RenameDialog } from '@/components/RenameDialog';
import { openModal } from '@/lib/modules/modal';
import { makeTestHarness } from '@/store/__tests__/makeTestHarness';
import type { TestHarness } from '@/store/__tests__/makeTestHarness';
import { renameDialogClosed, renameDialogConfirmed, renameDraftChanged } from '@/store/ui/ui.actions';
import { initialState as ui } from '@/store/ui/ui.reducer';

// jsdom has no modal dialog: the module that opens one is the service that the dialog attaches to its element
vi.mock('@/lib/modules/modal', () => ({ openModal: vi.fn() }));

const close = vi.fn();

beforeEach(() => {
	close.mockReset();
	vi.mocked(openModal).mockReset();
	vi.mocked(openModal).mockReturnValue(close);
});
afterEach(cleanup);

/** The dialog over a store in which it shows `draft` for the device `d1`, or is hidden. No listener runs: a test reads what a tap dispatches. */
function show(shown: boolean, draft = 'Phone'): TestHarness {
	const preloadedState = { ui: { ...ui, dialogs: { renameDevice: { show: shown, deviceId: shown ? 'd1' : null, draft } } } };
	const harness = makeTestHarness([], { preloadedState });
	render(
		<Provider store={harness.store}>
			<RenameDialog />
		</Provider>,
	);
	return harness;
}

describe('RenameDialog', () => {
	it('shows nothing and opens nothing while the store hides it', () => {
		show(false);

		expect(screen.queryByTestId('rename-dialog')).not.toBeInTheDocument();
		expect(openModal).not.toHaveBeenCalled();
	});

	it('opens as a modal one time, on its own element', () => {
		show(true);

		expect(openModal).toHaveBeenCalledTimes(1);
		expect(openModal).toHaveBeenCalledWith(screen.getByTestId('rename-dialog'));
	});

	it('shows the draft of the store', () => {
		show(true, 'My phone');

		expect(screen.getByTestId('rename-dialog-name')).toHaveValue('My phone');
	});

	it('typing dispatches one renameDraftChanged with the whole text', () => {
		const harness = show(true, 'Phone');

		fireEvent.change(screen.getByTestId('rename-dialog-name'), { target: { value: 'Phone 2' } });

		expect(harness.dispatched).toEqual([renameDraftChanged({ text: 'Phone 2' })]);
	});

	it('"Save" dispatches one renameDialogConfirmed', () => {
		const harness = show(true);

		fireEvent.click(screen.getByTestId('rename-dialog-save'));

		expect(harness.dispatched).toEqual([renameDialogConfirmed()]);
	});

	it('"Cancel" dispatches one renameDialogClosed', () => {
		const harness = show(true);

		fireEvent.click(screen.getByTestId('rename-dialog-cancel'));

		expect(harness.dispatched).toEqual([renameDialogClosed()]);
	});

	it('Escape dispatches one renameDialogClosed', () => {
		const harness = show(true);

		fireEvent(screen.getByTestId('rename-dialog'), new Event('cancel'));

		expect(harness.dispatched).toEqual([renameDialogClosed()]);
	});

	it('closes the modal when the store hides the dialog', () => {
		const harness = show(true);

		act(() => {
			harness.store.dispatch(renameDialogClosed());
		});

		expect(close).toHaveBeenCalledTimes(1);
		expect(screen.queryByTestId('rename-dialog')).not.toBeInTheDocument();
	});
});
