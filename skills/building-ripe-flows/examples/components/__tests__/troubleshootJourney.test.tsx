// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { Provider } from 'react-redux';
import { Troubleshoot } from '@/components/Troubleshoot';
import { makeTestHarness } from '@/store/__tests__/makeTestHarness';
import { settle } from '@/store/__tests__/settle';
import { cleanStorage } from '@/store/cleanup/api/cleanStorage';
import { listener as cleanupListener } from '@/store/cleanup/cleanup.listener';
import { flowStart } from '@/store/flows/flows.actions';
import { checkConnectivity } from '@/store/troubleshoot/api/checkConnectivity';
import { installFinished } from '@/store/troubleshoot/api/installFinished';
import { startInstall } from '@/store/troubleshoot/api/startInstall';
import { listener as troubleshootListener } from '@/store/troubleshoot/troubleshoot.listener';
import { TROUBLESHOOT_FLOW_ID as flowId } from '@/store/troubleshoot/types';

vi.mock('@/shared/api/monitoring', () => ({ reportError: vi.fn() }));
vi.mock('@/store/troubleshoot/api/checkConnectivity', () => ({ checkConnectivity: vi.fn() }));
vi.mock('@/store/troubleshoot/api/installFinished', () => ({ installFinished: vi.fn() }));
vi.mock('@/store/troubleshoot/api/startInstall', () => ({ startInstall: vi.fn() }));
vi.mock('@/store/cleanup/api/cleanStorage', () => ({ cleanStorage: vi.fn() }));

beforeEach(() => {
	vi.clearAllMocks();
	vi.mocked(checkConnectivity).mockResolvedValue(true);
	vi.mocked(startInstall).mockResolvedValue('i1');
	vi.mocked(installFinished).mockResolvedValue(true);
	vi.mocked(cleanStorage).mockResolvedValue(3);
});
afterEach(cleanup);

describe('Troubleshoot', () => {
	it('walks the storage path through the cleanup child flow to the summary', async () => {
		const harness = makeTestHarness([...troubleshootListener, ...cleanupListener]);
		render(
			<Provider store={harness.store}>
				<Troubleshoot />
			</Provider>,
		);
		await act(async () => {
			harness.store.dispatch(flowStart({ flowId }));
			await settle();
		});
		expect(screen.getByTestId('triage-step')).toBeInTheDocument();

		await act(async () => {
			fireEvent.click(screen.getByTestId('triage-step-storage'));
			await settle();
		});
		expect(screen.getByTestId('storage-step')).toBeInTheDocument();
		expect(screen.queryByTestId('triage-step')).not.toBeInTheDocument();

		await act(async () => {
			fireEvent.click(screen.getByTestId('storage-step-cleanup'));
			await settle();
		});
		expect(screen.getByTestId('cleanup-select-step')).toBeInTheDocument();
		expect(screen.getByTestId('storage-step-continue')).toBeDisabled();

		await act(async () => {
			fireEvent.click(screen.getByTestId('cleanup-select-step-cache'));
			await settle();
		});
		expect(screen.getByTestId('cleanup-select-step-cache')).toHaveAttribute('data-selected', 'true');

		await act(async () => {
			fireEvent.click(screen.getByTestId('cleanup-select-step-clean'));
			await settle();
		});
		expect(cleanStorage).toHaveBeenCalledWith(['cache']);
		expect(screen.getByTestId('cleanup-summary-step-freed')).toHaveTextContent('Freed 3 GB.');

		await act(async () => {
			fireEvent.click(screen.getByTestId('cleanup-summary-step-done'));
			await settle();
		});
		expect(screen.getByTestId('update-step')).toBeInTheDocument();
		expect(screen.queryByTestId('storage-step')).not.toBeInTheDocument();

		await act(async () => {
			fireEvent.click(screen.getByTestId('update-step-skip'));
			await settle();
		});
		expect(screen.getByTestId('summary-step-storage')).toHaveTextContent('Storage: freed 3 GB');
		expect(screen.getByTestId('summary-step-update')).toHaveTextContent('Update: not installed');
	});
});
