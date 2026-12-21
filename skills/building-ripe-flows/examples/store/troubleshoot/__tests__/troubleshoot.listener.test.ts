import { beforeEach, describe, expect, it, vi } from 'vitest';
import { flowsWith } from '@/store/__tests__/flowsWith';
import { makeTestHarness } from '@/store/__tests__/makeTestHarness';
import type { TestHarness } from '@/store/__tests__/makeTestHarness';
import { settle } from '@/store/__tests__/settle';
import { cleanStorage } from '@/store/cleanup/api/cleanStorage';
import { listener as cleanup } from '@/store/cleanup/cleanup.listener';
import { thrownFailure } from '@/store/failure';
import { flowBack, flowCancel, flowGoto, flowNext, flowSetCurrent, flowStart, setStepData } from '@/store/flows/flows.actions';
import { flowsReducer } from '@/store/flows/flows.reducer';
import { checkConnectivity } from '../api/checkConnectivity';
import { installFinished } from '../api/installFinished';
import { startInstall } from '../api/startInstall';
import {
	checkConnectivityFailure,
	installFinishedFailure,
	rerun,
	startInstallFailure,
	storageCleanupRequested,
	triageSubmitRequested,
	updateInstallRequested,
} from '../troubleshoot.actions';
import { listener } from '../troubleshoot.listener';
import {
	selectBatteryScreen,
	selectDrainsFast,
	selectFreedGB,
	selectOnline,
	selectReport,
	selectSymptom,
	selectUpdateInstalling,
} from '../troubleshoot.selectors';
import { STEP, TROUBLESHOOT_FLOW_ID as flowId } from '../types';

vi.mock('../api/checkConnectivity', () => ({ checkConnectivity: vi.fn() }));
vi.mock('../api/installFinished', () => ({ installFinished: vi.fn() }));
vi.mock('../api/startInstall', () => ({ startInstall: vi.fn() }));
vi.mock('@/store/cleanup/api/cleanStorage', () => ({ cleanStorage: vi.fn() }));

type Data = Record<string, Record<string, unknown>>;

/** The journey's listeners over a run that is on `step` with `data`. */
function on(step: string, data: Data = {}): TestHarness {
	return makeTestHarness([...listener, ...cleanup], { preloadedState: flowsWith(flowId, { status: 'active', currentStep: step, data }) });
}

const flow = (harness: TestHarness) => harness.store.getState().flows.byId[flowId];
const child = (harness: TestHarness) => harness.store.getState().flows.byId.cleanup;
const commits = (harness: TestHarness) => harness.dispatched.filter(flowSetCurrent.match).map((action) => action.payload.step);

async function send(harness: TestHarness, action: Parameters<TestHarness['store']['dispatch']>[0]): Promise<void> {
	harness.store.dispatch(action);
	await settle();
}

/** A promise the test resolves by hand, for work that is in flight while something else happens. */
function deferred<T>() {
	let resolve: (value: T) => void = () => undefined;
	let reject: (error: Error) => void = () => undefined;
	const promise = new Promise<T>((done, fail) => {
		resolve = done;
		reject = fail;
	});
	return { promise, resolve, reject };
}

beforeEach(() => {
	vi.clearAllMocks();
	vi.mocked(checkConnectivity).mockResolvedValue(true);
	vi.mocked(startInstall).mockResolvedValue('i1');
	vi.mocked(installFinished).mockResolvedValue(true);
	vi.mocked(cleanStorage).mockResolvedValue(1.5);
});

describe('the declaration', () => {
	it('the STEP map names the declared steps, in the declared order', () => {
		expect(Object.values(STEP)).toEqual(flowsReducer(undefined, { type: '@@init' }).byId[flowId].steps);
	});
});

describe('the brain: flowNext', () => {
	it.each([
		['battery', 'battery'],
		['connectivity', 'connectivity'],
		['storage', 'storage'],
		['unsure', 'battery'],
	] as const)('one tap on the symptom "%s" stores it and moves to %s', async (symptom, step) => {
		const harness = on('triage');

		await send(harness, triageSubmitRequested({ symptom }));

		expect(selectSymptom(harness.store.getState())).toBe(symptom);
		expect(flow(harness).currentStep).toBe(step);
	});

	it('an unsure user gets every check in the declared order, then the update, the summary and the end', async () => {
		const harness = on('triage');
		await send(harness, triageSubmitRequested({ symptom: 'unsure' }));
		harness.store.dispatch(setStepData({ flowId, step: 'battery', patch: { drainsFast: true } }));

		for (let move = 0; move < 5; move += 1) await send(harness, flowNext({ flowId }));

		expect(commits(harness)).toEqual(['battery', 'connectivity', 'storage', 'update', 'summary']);
		expect(flow(harness).status).toBe('completed');
	});

	it('a user with one symptom gets its check, then the update', async () => {
		const harness = on('triage');
		await send(harness, triageSubmitRequested({ symptom: 'connectivity' }));

		await send(harness, flowNext({ flowId }));

		expect(commits(harness)).toEqual(['connectivity', 'update']);
	});

	it.each([
		['triage', {}],
		['battery', { triage: { symptom: 'unsure' } }],
	])('a step with no answer does not move: %s', async (step, data) => {
		const harness = on(step, data);

		await send(harness, flowNext({ flowId }));

		expect(flow(harness).currentStep).toBe(step);
		expect(commits(harness)).toEqual([]);
	});

	it('the connectivity step does not move while its check has no result', async () => {
		const check = deferred<boolean>();
		vi.mocked(checkConnectivity).mockReturnValue(check.promise);
		const harness = on('triage');
		await send(harness, triageSubmitRequested({ symptom: 'connectivity' }));

		await send(harness, flowNext({ flowId }));
		expect(flow(harness).currentStep).toBe('connectivity');
		check.resolve(false);
		await settle();
		await send(harness, flowNext({ flowId }));

		expect(flow(harness).currentStep).toBe('update');
	});

	it('a request for another flow changes nothing here', async () => {
		const harness = on('update');

		await send(harness, flowNext({ flowId: 'cleanup' }));

		expect(flow(harness).currentStep).toBe('update');
	});

	it('a named request from a step the flow is not on changes nothing', async () => {
		const harness = on('battery', { triage: { symptom: 'battery' } });

		await send(harness, triageSubmitRequested({ symptom: 'storage' }));

		expect(selectSymptom(harness.store.getState())).toBe('battery');
		expect(flow(harness).currentStep).toBe('battery');
	});
});

describe('the brain: flowBack and flowGoto', () => {
	it('flowBack with no history record goes to the step declared before this one', async () => {
		const harness = on('connectivity');

		await send(harness, flowBack({ flowId }));

		expect(flow(harness).currentStep).toBe('battery');
	});

	it('flowBack on the first step changes nothing', async () => {
		const harness = on('triage');

		await send(harness, flowBack({ flowId }));

		expect(commits(harness)).toEqual([]);
	});

	it('flowGoto returns to an earlier step, enters the current step again, and never goes ahead', async () => {
		const harness = on('storage');

		await send(harness, flowGoto({ flowId, step: 'summary' }));
		expect(flow(harness).currentStep).toBe('storage');
		await send(harness, flowGoto({ flowId, step: 'storage' }));
		await send(harness, flowGoto({ flowId, step: 'battery' }));

		expect(commits(harness)).toEqual(['storage', 'battery']);
	});

	it('no request moves a flow that is not active', async () => {
		const harness = makeTestHarness(listener, { preloadedState: flowsWith(flowId, { status: 'completed', currentStep: 'summary' }) });

		await send(harness, flowNext({ flowId }));
		await send(harness, flowBack({ flowId }));
		await send(harness, flowGoto({ flowId, step: 'triage' }));

		expect(flow(harness)).toMatchObject({ status: 'completed', currentStep: 'summary' });
	});
});

describe('entry: the connectivity check', () => {
	it('arriving on the step runs the check one time and stores the result', async () => {
		const harness = on('battery', { battery: { drainsFast: false }, triage: { symptom: 'unsure' } });

		await send(harness, flowNext({ flowId }));

		expect(checkConnectivity).toHaveBeenCalledTimes(1);
		expect(selectOnline(harness.store.getState())).toBe(true);
	});

	it('a check that fails dispatches its failure and is stored as failed; the step stays', async () => {
		vi.mocked(checkConnectivity).mockRejectedValue(new Error('network'));
		const harness = on('triage');

		await send(harness, triageSubmitRequested({ symptom: 'connectivity' }));

		expect(harness.dispatched).toContainEqual(checkConnectivityFailure({ failure: thrownFailure('troubleshoot/checkConnectivity', new Error('network')) }));
		expect(flow(harness)).toMatchObject({ currentStep: 'connectivity', data: { connectivity: { online: null, failed: true } } });
	});

	it('a result that lands after the user left the step is dropped', async () => {
		const check = deferred<boolean>();
		vi.mocked(checkConnectivity).mockReturnValue(check.promise);
		const harness = on('triage');
		await send(harness, triageSubmitRequested({ symptom: 'connectivity' }));

		await send(harness, flowBack({ flowId }));
		check.resolve(true);
		await settle();

		expect(flow(harness).currentStep).toBe('battery');
		expect(selectOnline(harness.store.getState())).toBeNull();
	});

	it('a failure that lands after the user left the step is dispatched and is not stored', async () => {
		const check = deferred<boolean>();
		vi.mocked(checkConnectivity).mockReturnValue(check.promise);
		const harness = on('triage');
		await send(harness, triageSubmitRequested({ symptom: 'connectivity' }));

		await send(harness, flowBack({ flowId }));
		check.reject(new Error('network'));
		await settle();

		expect(harness.dispatched).toContainEqual(checkConnectivityFailure({ failure: thrownFailure('troubleshoot/checkConnectivity', new Error('network')) }));
		expect(flow(harness).data.connectivity).toMatchObject({ failed: false });
	});

	it('rerun with the step enters it again: the check runs again and the old result is cleared first', async () => {
		const harness = on('triage');
		await send(harness, triageSubmitRequested({ symptom: 'connectivity' }));
		vi.mocked(checkConnectivity).mockResolvedValue(false);

		await send(harness, rerun({ step: 'connectivity' }));

		expect(checkConnectivity).toHaveBeenCalledTimes(2);
		expect(selectOnline(harness.store.getState())).toBe(false);
	});

	it('a second arrival while the first check is in flight replaces it: one result is written', async () => {
		const first = deferred<boolean>();
		vi.mocked(checkConnectivity).mockReturnValueOnce(first.promise).mockResolvedValueOnce(false);
		const harness = on('triage');
		await send(harness, triageSubmitRequested({ symptom: 'connectivity' }));

		await send(harness, rerun({ step: 'connectivity' }));
		first.resolve(true);
		await settle();

		expect(selectOnline(harness.store.getState())).toBe(false);
	});

	it('rerun with a step the flow is not on changes nothing; rerun with no step starts the journey again', async () => {
		const harness = on('update', { triage: { symptom: 'storage' } });

		await send(harness, rerun({ step: 'connectivity' }));
		expect(flow(harness).currentStep).toBe('update');
		await send(harness, rerun({}));

		expect(flow(harness)).toMatchObject({ status: 'active', currentStep: 'triage', data: {} });
	});
});

describe('work that the server runs: the update', () => {
	it('one tap starts one install, the step waits for it, and the flow moves on', async () => {
		const harness = on('update');

		await send(harness, updateInstallRequested());

		expect(startInstall).toHaveBeenCalledTimes(1);
		expect(installFinished).toHaveBeenCalledTimes(1);
		expect(installFinished).toHaveBeenCalledWith('i1');
		expect(flow(harness)).toMatchObject({ currentStep: 'summary', data: { update: { installed: true, installId: null, installing: false } } });
	});

	it('the tap stores the id of the install before the install has finished', async () => {
		vi.mocked(installFinished).mockReturnValue(deferred<boolean>().promise);
		const harness = on('update');

		await send(harness, updateInstallRequested());

		expect(flow(harness)).toMatchObject({ currentStep: 'update', data: { update: { installId: 'i1', installing: true } } });
	});

	it('an install that does not start dispatches its failure and is stored as failed; the step stays', async () => {
		vi.mocked(startInstall).mockRejectedValue(new Error('http 500'));
		const harness = on('update');

		await send(harness, updateInstallRequested());

		expect(harness.dispatched).toContainEqual(startInstallFailure({ failure: thrownFailure('troubleshoot/startInstall', new Error('http 500')) }));
		expect(installFinished).not.toHaveBeenCalled();
		expect(flow(harness)).toMatchObject({ currentStep: 'update', data: { update: { installing: false, failed: true } } });
	});

	it('an install that the server could not finish is stored as failed, and the next tap starts a new one', async () => {
		vi.mocked(installFinished).mockResolvedValueOnce(false);
		vi.mocked(startInstall).mockResolvedValueOnce('i1').mockResolvedValueOnce('i2');
		const harness = on('update');

		await send(harness, updateInstallRequested());
		expect(flow(harness)).toMatchObject({ currentStep: 'update', data: { update: { installId: null, installing: false, failed: true } } });
		await send(harness, updateInstallRequested());

		expect(startInstall).toHaveBeenCalledTimes(2);
		expect(installFinished).toHaveBeenLastCalledWith('i2');
		expect(flow(harness).currentStep).toBe('summary');
	});

	it('an answer that does not arrive dispatches its failure and the id stays: the next tap reads the same install and starts none', async () => {
		vi.mocked(installFinished).mockRejectedValueOnce(new Error('network'));
		const harness = on('update');

		await send(harness, updateInstallRequested());
		expect(harness.dispatched).toContainEqual(installFinishedFailure({ failure: thrownFailure('troubleshoot/installFinished', new Error('network')) }));
		expect(flow(harness)).toMatchObject({ currentStep: 'update', data: { update: { installId: 'i1', installing: false, failed: true } } });
		await send(harness, updateInstallRequested());

		expect(startInstall).toHaveBeenCalledTimes(1);
		expect(installFinished).toHaveBeenCalledTimes(2);
		expect(installFinished).toHaveBeenLastCalledWith('i1');
		expect(flow(harness).currentStep).toBe('summary');
	});

	it('a second tap does nothing while the install starts and while it runs', async () => {
		const started = deferred<string>();
		const finished = deferred<boolean>();
		vi.mocked(startInstall).mockReturnValue(started.promise);
		vi.mocked(installFinished).mockReturnValue(finished.promise);
		const harness = on('update');

		await send(harness, updateInstallRequested());
		expect(selectUpdateInstalling(harness.store.getState())).toBe(true);
		await send(harness, updateInstallRequested()); // while the install starts
		started.resolve('i1');
		await settle();
		await send(harness, updateInstallRequested()); // while the install runs
		finished.resolve(true);
		await settle();

		expect(startInstall).toHaveBeenCalledTimes(1);
		expect(installFinished).toHaveBeenCalledTimes(1);
		expect(selectUpdateInstalling(harness.store.getState())).toBe(false);
		expect(flow(harness).currentStep).toBe('summary');
	});

	it('arriving on the step with an install on the server joins that install and starts none', async () => {
		const finished = deferred<boolean>();
		vi.mocked(installFinished).mockReturnValue(finished.promise);
		const harness = on('summary', { triage: { symptom: 'storage' }, update: { installId: 'i1' } });

		await send(harness, flowBack({ flowId }));
		expect(flow(harness)).toMatchObject({ currentStep: 'update', data: { update: { installId: 'i1', installing: true, failed: false } } });
		finished.resolve(true);
		await settle();

		expect(startInstall).not.toHaveBeenCalled();
		expect(installFinished).toHaveBeenCalledTimes(1);
		expect(installFinished).toHaveBeenCalledWith('i1');
		expect(flow(harness)).toMatchObject({ currentStep: 'summary', data: { update: { installed: true, installId: null } } });
	});

	it('arriving on the step with no install on the server starts nothing, and clears an old failure and an old "in flight"', async () => {
		const harness = on('summary', { triage: { symptom: 'storage' }, update: { installing: true, failed: true } });

		await send(harness, flowBack({ flowId }));

		expect(startInstall).not.toHaveBeenCalled();
		expect(installFinished).not.toHaveBeenCalled();
		expect(flow(harness)).toMatchObject({ currentStep: 'update', data: { update: { installing: false, failed: false } } });
	});

	it('the user leaves during the install and comes back: the late answer is dropped, and the step joins the same install again', async () => {
		const first = deferred<boolean>();
		vi.mocked(installFinished).mockReturnValueOnce(first.promise);
		const harness = on('update', { triage: { symptom: 'storage' } });

		await send(harness, updateInstallRequested());
		await send(harness, flowBack({ flowId }));
		first.resolve(true);
		await settle();
		expect(flow(harness)).toMatchObject({ currentStep: 'storage', data: { update: { installId: 'i1' } } });
		expect(flow(harness).data.update.installed).toBeUndefined();
		await send(harness, flowNext({ flowId }));

		expect(startInstall).toHaveBeenCalledTimes(1);
		expect(installFinished).toHaveBeenCalledTimes(2);
		expect(installFinished).toHaveBeenLastCalledWith('i1');
		expect(flow(harness)).toMatchObject({ currentStep: 'summary', data: { update: { installed: true, installId: null } } });
	});

	it('the request from another step starts no install', async () => {
		const harness = on('storage', { triage: { symptom: 'storage' } });

		await send(harness, updateInstallRequested());

		expect(startInstall).not.toHaveBeenCalled();
		expect(flow(harness).currentStep).toBe('storage');
	});

	it('the Skip button is a plain flowNext: the flow moves on with nothing installed', async () => {
		const harness = on('update');

		await send(harness, flowNext({ flowId }));

		expect(startInstall).not.toHaveBeenCalled();
		expect(flow(harness).currentStep).toBe('summary');
		expect(selectReport(harness.store.getState()).updated).toBe(false);
	});
});

describe('the sub-flow: cleanup inside the storage step', () => {
	async function cleanupDone(harness: TestHarness): Promise<void> {
		await send(harness, storageCleanupRequested());
		harness.store.dispatch(setStepData({ flowId: 'cleanup', step: 'select', patch: { targets: ['cache'] } }));
		await send(harness, flowNext({ flowId: 'cleanup' })); // select → cleaning; the cleanup runs and moves to its summary
		await send(harness, flowNext({ flowId: 'cleanup' })); // summary → done
	}

	it('the request starts the child; the parent stays on its step', async () => {
		const harness = on('storage');

		await send(harness, storageCleanupRequested());

		expect(child(harness)).toMatchObject({ status: 'active', currentStep: 'select' });
		expect(flow(harness).currentStep).toBe('storage');
	});

	it('when the child is done, its result becomes the step\'s data and the parent moves on', async () => {
		const harness = on('storage', { triage: { symptom: 'storage' } });

		await cleanupDone(harness);

		expect(cleanStorage).toHaveBeenCalledWith(['cache']);
		expect(child(harness).status).toBe('completed');
		expect(selectFreedGB(harness.store.getState())).toBe(1.5);
		expect(flow(harness).currentStep).toBe('update');
	});

	it('the Continue button without a cleanup is a plain flowNext', async () => {
		const harness = on('storage', { triage: { symptom: 'storage' } });

		await send(harness, flowNext({ flowId }));

		expect(flow(harness).currentStep).toBe('update');
		expect(selectFreedGB(harness.store.getState())).toBeNull();
	});

	it('cancelling the parent cancels a child that is active', async () => {
		const harness = on('storage');
		await send(harness, storageCleanupRequested());

		await send(harness, flowCancel({ flowId }));

		expect(child(harness).status).toBe('cancelled');
	});

	it('leaving the storage step cancels a child that is active', async () => {
		const harness = on('storage');
		await send(harness, storageCleanupRequested());

		await send(harness, flowBack({ flowId }));

		expect(flow(harness).currentStep).toBe('connectivity');
		expect(child(harness).status).toBe('cancelled');
	});

	it('a cleanup that ends while the parent is on another step moves nothing', async () => {
		const harness = on('update');
		harness.store.dispatch(flowStart({ flowId: 'cleanup' }));

		await send(harness, { type: 'flows/done', payload: { flowId: 'cleanup' } });

		expect(flow(harness).currentStep).toBe('update');
	});

	it('the request from another step starts no child', async () => {
		const harness = on('update');

		await send(harness, storageCleanupRequested());

		expect(child(harness).status).toBe('idle');
	});
});

describe('typed step data', () => {
	it('each selector gives a typed value, and null for a value that is missing or of the wrong type', () => {
		const typed = on('summary', { triage: { symptom: 'storage' }, battery: { drainsFast: true }, storage: { freedGB: 2 } }).store.getState();
		const wrong = on('summary', { triage: { symptom: 'loud' }, battery: { drainsFast: 'yes' }, storage: { freedGB: '2' } }).store.getState();

		expect([selectSymptom(typed), selectDrainsFast(typed), selectFreedGB(typed)]).toEqual(['storage', true, 2]);
		expect([selectSymptom(wrong), selectDrainsFast(wrong), selectFreedGB(wrong)]).toEqual([null, null, null]);
	});

	it('the report gathers one value from each step, and is the same object until the data changes', () => {
		const harness = on('summary', { triage: { symptom: 'unsure' }, battery: { drainsFast: true }, connectivity: { online: false }, update: { installed: true } });
		const report = selectReport(harness.store.getState());

		expect(report).toEqual({ symptom: 'unsure', drainsFast: true, online: false, freedGB: null, updated: true });
		expect(selectReport(harness.store.getState())).toBe(report);
	});

	it.each([
		[{}, 'question'],
		[{ battery: { drainsFast: true } }, 'advice'],
		[{ battery: { drainsFast: false } }, 'healthy'],
	] as const)('a step with several screens: the selector names the screen for %j', (data, screen) => {
		expect(selectBatteryScreen(on('battery', data).store.getState())).toBe(screen);
	});
});
