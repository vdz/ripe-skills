import { beforeEach, describe, expect, it, vi } from 'vitest';
import { flowsWith } from '@/store/__tests__/flowsWith';
import { makeJourneyHarness } from '@/store/__tests__/journeyHarness';
import type { JourneyHarness, JourneyHarnessOptions } from '@/store/__tests__/journeyHarness';
import { appStarted } from '@/store/app/app.actions';
import { listener as flows } from '@/store/flows/flows.listener';
import { stateRestore } from '@/store/snapshot/snapshot.actions';
import { installFinished } from '../api/installFinished';
import { startInstall } from '../api/startInstall';
import { listener as address } from '../troubleshoot.address.listener';
import { updateInstallRequested } from '../troubleshoot.actions';
import { listener as brain } from '../troubleshoot.listener';
import { TROUBLESHOOT_FLOW_ID as flowId } from '../types';

vi.mock('@/shared/api/monitoring', () => ({ reportError: vi.fn() }));
vi.mock('../api/checkConnectivity', () => ({ checkConnectivity: vi.fn() }));
vi.mock('../api/installFinished', () => ({ installFinished: vi.fn() }));
vi.mock('../api/startInstall', () => ({ startInstall: vi.fn() }));

const setup = (options: JourneyHarnessOptions = {}): JourneyHarness => makeJourneyHarness([...flows, ...brain, ...address], options);
const flow = (harness: JourneyHarness) => harness.store.getState().flows.byId[flowId];

/** The app with a run that is on the update step. */
async function onUpdate(): Promise<JourneyHarness> {
	const preloadedState = flowsWith(flowId, { status: 'active', currentStep: 'update', data: { triage: { symptom: 'storage' } } });
	const harness = setup({ preloadedState, entries: ['/home', '/troubleshoot/update'] });
	await harness.load();
	return harness;
}

/** The app after a refresh: a new store restores the state that the store before it had, and starts, as `main.tsx` does.
 *  Then the app reports the address that the tab shows. */
async function refresh(before: JourneyHarness, pathname: string): Promise<JourneyHarness> {
	const harness = setup({ entries: ['/home', pathname] });
	harness.store.dispatch(stateRestore({ state: before.store.getState(), savedAt: 1000 }));
	harness.store.dispatch(appStarted());
	await harness.load();
	return harness;
}

beforeEach(() => {
	vi.clearAllMocks();
	vi.mocked(startInstall).mockResolvedValue('i1');
	vi.mocked(installFinished).mockResolvedValue(true);
});

describe('a refresh on the update step', () => {
	it('a refresh during the install joins the same install and starts no second one', async () => {
		// the install runs on the server, and the answer to this tab never arrives: the tab is refreshed first
		vi.mocked(installFinished).mockReturnValueOnce(new Promise<boolean>(() => undefined));
		const before = await onUpdate();
		await before.send(updateInstallRequested());
		expect(flow(before)).toMatchObject({ currentStep: 'update', data: { update: { installId: 'i1' } } });
		vi.clearAllMocks();

		const after = await refresh(before, '/troubleshoot/update');

		expect(startInstall).not.toHaveBeenCalled();
		expect(installFinished).toHaveBeenCalledTimes(1);
		expect(installFinished).toHaveBeenCalledWith('i1');
		expect(flow(after)).toMatchObject({ currentStep: 'summary', data: { update: { installed: true, installId: null } } });
		expect(after.at()).toBe('/troubleshoot/summary');
	});

	it('a refresh before any tap starts nothing: the step waits for the tap', async () => {
		const before = await onUpdate();

		const after = await refresh(before, '/troubleshoot/update');

		expect(startInstall).not.toHaveBeenCalled();
		expect(installFinished).not.toHaveBeenCalled();
		expect(flow(after)).toMatchObject({ status: 'active', currentStep: 'update' });
		expect(after.at()).toBe('/troubleshoot/update');
	});
});
