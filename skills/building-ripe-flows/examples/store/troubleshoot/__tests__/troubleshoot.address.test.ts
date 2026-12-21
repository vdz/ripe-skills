import { beforeEach, describe, expect, it, vi } from 'vitest';
import { flowsWith } from '@/store/__tests__/flowsWith';
import { makeJourneyHarness } from '@/store/__tests__/journeyHarness';
import type { JourneyHarness, JourneyHarnessOptions } from '@/store/__tests__/journeyHarness';
import { loc } from '@/store/__tests__/makeTestHarness';
import { settle } from '@/store/__tests__/settle';
import { listener as cleanup } from '@/store/cleanup/cleanup.listener';
import { flowBack, flowCancel, flowDone, flowGoto, flowNext, flowSetCurrent, setStepData } from '@/store/flows/flows.actions';
import { setLocation } from '@/store/router/router.actions';
import type { Listener } from '@/store/types';
import { checkConnectivity } from '../api/checkConnectivity';
import { listener as address } from '../troubleshoot.address.listener';
import { triageSubmitRequested } from '../troubleshoot.actions';
import { listener as brain } from '../troubleshoot.listener';
import { TROUBLESHOOT_FLOW_ID as flowId } from '../types';

vi.mock('@/shared/api/monitoring', () => ({ reportError: vi.fn() }));
vi.mock('../api/checkConnectivity', () => ({ checkConnectivity: vi.fn() }));

/** The data of a run in which the user was unsure, so every step is on the way. */
const WALKED = { triage: { symptom: 'unsure' }, battery: { drainsFast: false }, connectivity: { online: true } };

interface Setup extends JourneyHarnessOptions {
	/** Which listeners the store registers first. The app registers the address listeners last. */
	order?: 'address last' | 'address first';
	/** More listeners, registered with the brain. */
	extra?: Listener[];
}

function setup({ order = 'address last', extra = [], ...options }: Setup = {}): JourneyHarness {
	const brains = [...extra, ...brain, ...cleanup];
	return makeJourneyHarness(order === 'address last' ? [...brains, ...address] : [...address, ...brains], options);
}

/** A run that is already on `step`, as after a refresh. */
const running = (step: string) => flowsWith(flowId, { status: 'active', currentStep: step, data: WALKED });

const flow = (harness: JourneyHarness) => harness.store.getState().flows.byId[flowId];
const entry = (harness: JourneyHarness) => harness.router.state.location;
const arrivedBy = (harness: JourneyHarness) => harness.router.state.historyAction;

/** One move per step of an unsure user's run, through the brain. */
const MOVES: [string, (harness: JourneyHarness) => Promise<void>][] = [
	['battery', (harness) => harness.send(triageSubmitRequested({ symptom: 'unsure' }))],
	['connectivity', async (harness) => {
		harness.store.dispatch(setStepData({ flowId, step: 'battery', patch: { drainsFast: false } }));
		await harness.send(flowNext({ flowId }));
	}],
	['storage', (harness) => harness.send(flowNext({ flowId }))],
	['update', (harness) => harness.send(flowNext({ flowId }))],
	['summary', (harness) => harness.send(flowNext({ flowId }))],
];

/** Opens the journey by a link from the page the router is on, then moves on to `step`: one pushed entry per step. */
async function walkTo(harness: JourneyHarness, step: string): Promise<void> {
	await harness.go('/troubleshoot');
	if (step === 'triage') return;
	for (const [reached, move] of MOVES) {
		await move(harness);
		if (reached === step) return;
	}
}

beforeEach(() => {
	vi.clearAllMocks();
	vi.mocked(checkConnectivity).mockResolvedValue(true);
});

describe('the start of the journey', () => {
	it('route-start: the root starts the flow, and the first step takes the place of the root in history', async () => {
		const harness = setup();

		await harness.go('/troubleshoot');

		expect(flow(harness)).toMatchObject({ status: 'active', currentStep: 'triage' });
		expect(entry(harness)).toMatchObject({ pathname: '/troubleshoot/triage', state: { trail: [], behind: true } });
		expect(arrivedBy(harness)).toBe('REPLACE');
	});

	it('fresh run: on a completed flow the root starts again at the first step with empty data', async () => {
		const harness = setup({ preloadedState: flowsWith(flowId, { status: 'completed', currentStep: 'summary', data: WALKED }) });

		await harness.go('/troubleshoot');

		expect(flow(harness)).toMatchObject({ status: 'active', currentStep: 'triage', data: {} });
		expect(harness.at()).toBe('/troubleshoot/triage');
	});

	it('the root returns to a run in progress and does not restart it', async () => {
		const harness = setup({ preloadedState: running('storage') });

		await harness.go('/troubleshoot');

		expect(flow(harness)).toMatchObject({ status: 'active', currentStep: 'storage', data: WALKED });
		expect(entry(harness)).toMatchObject({ pathname: '/troubleshoot/storage', state: { trail: [], behind: true } });
	});
});

describe('moves inside the journey', () => {
	it('progress is pushed: the new entry records the step behind it', async () => {
		const harness = setup();
		await harness.go('/troubleshoot');

		await harness.send(triageSubmitRequested({ symptom: 'unsure' }));

		expect(entry(harness)).toMatchObject({ pathname: '/troubleshoot/battery', state: { trail: ['triage'], behind: true } });
		expect(arrivedBy(harness)).toBe('PUSH');
	});

	it('Back leaves from the first step', async () => {
		const harness = setup();
		await harness.go('/troubleshoot');

		await harness.back();

		expect(harness.at()).toBe('/devices');
	});

	it('Back by address: the flow follows the browser to the step behind', async () => {
		const harness = setup();
		await walkTo(harness, 'battery');

		await harness.back();

		expect(harness.at()).toBe('/troubleshoot/triage');
		expect(flow(harness).currentStep).toBe('triage');
	});

	it('the in-app Back is the same move: it goes back to the entry behind, so one more Back leaves the journey', async () => {
		const harness = setup();
		await harness.go('/troubleshoot');
		const first = harness.key();
		await harness.send(triageSubmitRequested({ symptom: 'unsure' }));

		await harness.send(flowBack({ flowId }));

		expect(entry(harness)).toMatchObject({ pathname: '/troubleshoot/triage', key: first });
		expect(arrivedBy(harness)).toBe('POP');
		expect(harness.dispatched.some(flowGoto.match)).toBe(false);
		await harness.back();
		expect(harness.at()).toBe('/devices');
	});

	it('the in-app Back returns to the step the user came from, not to the step declared before this one', async () => {
		const harness = setup();
		await harness.go('/troubleshoot');
		await harness.send(triageSubmitRequested({ symptom: 'storage' })); // triage → storage → update
		await harness.send(flowNext({ flowId }));
		expect(flow(harness).currentStep).toBe('update');

		await harness.send(flowBack({ flowId }));
		expect(flow(harness).currentStep).toBe('storage');
		await harness.send(flowBack({ flowId }));

		expect(flow(harness).currentStep).toBe('triage');
		expect(harness.at()).toBe('/troubleshoot/triage');
	});

	it('jump back: an approved flowGoto two steps back goes back two entries and writes none', async () => {
		const harness = setup();
		await harness.go('/troubleshoot');
		const first = harness.key();
		await walkOn(harness, 'connectivity');

		await harness.send(flowGoto({ flowId, step: 'triage' }));

		expect(entry(harness)).toMatchObject({ pathname: '/troubleshoot/triage', key: first });
		expect(arrivedBy(harness)).toBe('POP');
		expect(flow(harness).currentStep).toBe('triage');
	});

	it('refused Forward: the flow stays, and the router returns to the entry that shows the current step', async () => {
		const harness = setup();
		await walkTo(harness, 'connectivity');
		await harness.back();
		expect(flow(harness).currentStep).toBe('battery');
		const battery = harness.key();

		await harness.back(1);

		expect(flow(harness).currentStep).toBe('battery');
		expect(entry(harness)).toMatchObject({ pathname: '/troubleshoot/battery', key: battery });
		await harness.back();
		expect(harness.at()).toBe('/troubleshoot/triage');
		await harness.back();
		expect(harness.at()).toBe('/devices');
	});

	it('refused address: a link to a later step changes nothing and leaves no second entry for the current step', async () => {
		const harness = setup();
		await harness.go('/troubleshoot');
		const first = harness.key();

		await harness.go('/troubleshoot/summary');

		expect(flow(harness).currentStep).toBe('triage');
		expect(entry(harness)).toMatchObject({ pathname: '/troubleshoot/triage', key: first });
		await harness.back();
		expect(harness.at()).toBe('/devices');
	});

	it('an address reaches an earlier step: the flow goes there and the address stays', async () => {
		const harness = setup();
		await walkTo(harness, 'storage');

		await harness.go('/troubleshoot/battery');

		expect(flow(harness).currentStep).toBe('battery');
		expect(harness.at()).toBe('/troubleshoot/battery');
		expect(arrivedBy(harness)).toBe('PUSH');
	});

	it('an address that names no step is corrected to the current step', async () => {
		const harness = setup();
		await walkTo(harness, 'battery');
		const battery = harness.key();

		await harness.go('/troubleshoot/nothing');

		expect(flow(harness).currentStep).toBe('battery');
		expect(entry(harness)).toMatchObject({ pathname: '/troubleshoot/battery', key: battery });
	});

	it('older address dropped: a setLocation for an address the router has left changes nothing', async () => {
		const harness = setup();
		await walkTo(harness, 'battery');

		await harness.send(setLocation({ location: loc('/troubleshoot/triage') }));

		expect(flow(harness).currentStep).toBe('battery');
		expect(harness.at()).toBe('/troubleshoot/battery');
	});

	it('another screen: a move of the flow leaves the address of another screen alone', async () => {
		const harness = setup({ preloadedState: running('battery'), entries: ['/home', '/settings'] });

		await harness.send(flowSetCurrent({ flowId, step: 'connectivity' }));

		expect(flow(harness).currentStep).toBe('connectivity');
		expect(harness.at()).toBe('/settings');
	});

	it('arriving from another screen enters the current step again', async () => {
		const harness = setup();
		await walkTo(harness, 'connectivity');
		await harness.go('/settings');
		vi.mocked(checkConnectivity).mockClear();

		await harness.back();

		expect(harness.at()).toBe('/troubleshoot/connectivity');
		expect(checkConnectivity).toHaveBeenCalledTimes(1);
	});
});

/** From the first step on to `step`, through the brain. */
async function walkOn(harness: JourneyHarness, step: string): Promise<void> {
	for (const [reached, move] of MOVES) {
		await move(harness);
		if (reached === step) return;
	}
}

describe('the end of the journey', () => {
	it('done: the result takes the place of the first entry, so one Back leaves for the page before the journey', async () => {
		const harness = setup();
		await walkTo(harness, 'summary');

		await harness.send(flowNext({ flowId }));

		expect(flow(harness).status).toBe('completed');
		expect(harness.at()).toBe('/troubleshoot/result');
		await harness.back();
		expect(harness.at()).toBe('/devices');
		await harness.back();
		expect(harness.at()).toBe('/home');
	});

	it('done, with no bridge: the listener itself waits for the go-back and then writes the result', async () => {
		const harness = setup({ bridge: false });
		await harness.router.navigate('/troubleshoot');
		await harness.load();
		for (const step of ['battery', 'connectivity', 'summary']) await harness.send(flowSetCurrent({ flowId, step }));

		await harness.send(flowDone({ flowId }));

		expect(harness.at()).toBe('/troubleshoot/result');
		expect(arrivedBy(harness)).toBe('REPLACE');
		await harness.router.navigate(-1);
		expect(harness.at()).toBe('/devices');
	});

	it('cancel returns to the origin: back over the journey to the entry it was opened from', async () => {
		const harness = setup();
		const origin = harness.key();
		await walkTo(harness, 'connectivity');

		await harness.send(flowCancel({ flowId }));

		expect(entry(harness)).toMatchObject({ pathname: '/devices', key: origin, state: null });
		await harness.back();
		expect(harness.at()).toBe('/home');
	});

	it('cancel on the first step, opened from a page of the app: one entry back', async () => {
		const harness = setup();
		await harness.go('/troubleshoot');

		await harness.send(flowCancel({ flowId }));

		expect(harness.at()).toBe('/devices');
		expect(arrivedBy(harness)).toBe('POP');
	});

	it('cancel with nothing behind: a journey opened by a cold link ends on the cancelled address, in its first entry', async () => {
		const harness = setup({ entries: ['/troubleshoot/triage'] });
		await harness.load();
		expect(flow(harness)).toMatchObject({ status: 'active', currentStep: 'triage' });
		await harness.send(triageSubmitRequested({ symptom: 'unsure' }));

		await harness.send(flowCancel({ flowId }));

		expect(harness.at()).toBe('/troubleshoot/cancelled');
		await harness.back();
		expect(harness.at()).toBe('/troubleshoot/cancelled'); // nothing behind it in this tab
	});

	it('cancel, opened by a typed root (it arrives as a load, not as a link): the cancelled address, then Back leaves', async () => {
		const harness = setup({ entries: ['/home', '/troubleshoot'] });
		await harness.load();
		expect(entry(harness)).toMatchObject({ pathname: '/troubleshoot/triage', state: { trail: [], behind: false } });
		await harness.send(triageSubmitRequested({ symptom: 'unsure' }));

		await harness.send(flowCancel({ flowId }));

		expect(harness.at()).toBe('/troubleshoot/cancelled');
		await harness.back();
		expect(harness.at()).toBe('/home');
	});

	it('forward after done: an old step entry sends the router back to the result entry; no second result', async () => {
		const harness = setup();
		await walkTo(harness, 'summary');
		await harness.send(flowNext({ flowId }));
		const result = harness.key();

		await harness.back(1);

		expect(entry(harness)).toMatchObject({ pathname: '/troubleshoot/result', key: result });
		expect(flow(harness).status).toBe('completed');
		await harness.back();
		expect(harness.at()).toBe('/devices');
	});

	it('forward after a cancel: the old first entry sends the router back to the origin page', async () => {
		const harness = setup();
		const origin = harness.key();
		await walkTo(harness, 'battery');
		await harness.send(flowCancel({ flowId }));

		await harness.back(1);

		expect(entry(harness)).toMatchObject({ pathname: '/devices', key: origin });
		expect(flow(harness).status).toBe('cancelled');
	});

	const turns = [
		['address last', 'memory'],
		['address first', 'memory'],
		['address last', 'browser'],
		['address first', 'browser'],
	] as const;

	it.each(turns)('two actions, one turn (%s, %s history): the last step and done end on the result in the first entry', async (order, history) => {
		const harness = setup({ order, history });
		await walkTo(harness, 'update');

		const before = harness.reported().length;
		harness.store.dispatch(flowSetCurrent({ flowId, step: 'summary' }));
		harness.store.dispatch(flowDone({ flowId }));
		await settle();

		// the summary step's push lands first; done then goes back over every step entry, and the result replaces the first one
		expect(harness.reported().slice(before)).toEqual(['/troubleshoot/summary', '/troubleshoot/triage', '/troubleshoot/result']);
		expect(harness.at()).toBe('/troubleshoot/result');
		await harness.back();
		expect(harness.at()).toBe('/devices');
	});

	it.each(turns)('a listener that ends the flow on reaching the last step (%s, %s history): the result lands in the first entry', async (order, history) => {
		const finisher: Listener = {
			actionCreator: flowSetCurrent,
			effect: (action, api) => {
				if (flowSetCurrent.match(action) && action.payload.step === 'summary') api.dispatch(flowDone({ flowId }));
			},
		};
		const harness = setup({ order, history, extra: [finisher] });
		await walkTo(harness, 'update');

		await harness.send(flowNext({ flowId }));

		expect(flow(harness).status).toBe('completed');
		expect(harness.at()).toBe('/troubleshoot/result');
		await harness.back();
		expect(harness.at()).toBe('/devices');
		await harness.back();
		expect(harness.at()).toBe('/home');
	});
});

describe('a refresh and a cold link', () => {
	const saved = [
		'/home',
		'/devices',
		{ pathname: '/troubleshoot/triage', state: { trail: [], behind: true } },
		{ pathname: '/troubleshoot/battery', state: { trail: ['triage'], behind: true } },
		{ pathname: '/troubleshoot/connectivity', state: { trail: ['triage', 'battery'], behind: true } },
	];

	it('refresh: the first address after a load asks for nothing, because the restore entered the step; the address stays', async () => {
		const harness = setup({ preloadedState: running('connectivity'), entries: saved });

		await harness.load();

		expect(harness.dispatched.filter(flowGoto.match)).toHaveLength(0);
		expect(harness.dispatched.filter(flowSetCurrent.match)).toHaveLength(0);
		expect(checkConnectivity).not.toHaveBeenCalled();
		expect(harness.at()).toBe('/troubleshoot/connectivity');
	});

	it('refresh: the entries keep their records, so the in-app Back still goes back to the entry behind', async () => {
		const harness = setup({ preloadedState: running('connectivity'), entries: saved });
		await harness.load();

		await harness.send(flowBack({ flowId }));

		expect(harness.at()).toBe('/troubleshoot/battery');
		expect(arrivedBy(harness)).toBe('POP');
	});

	it('refresh: cancel still goes back over the journey to the page it was opened from', async () => {
		const harness = setup({ preloadedState: running('connectivity'), entries: saved });
		await harness.load();

		await harness.send(flowCancel({ flowId }));

		expect(harness.at()).toBe('/devices');
		await harness.back();
		expect(harness.at()).toBe('/home');
	});

	it('refresh: done still puts the result in the first entry of the journey', async () => {
		const harness = setup({ preloadedState: running('connectivity'), entries: saved });
		await harness.load();

		await harness.send(flowDone({ flowId }));

		expect(harness.at()).toBe('/troubleshoot/result');
		await harness.back();
		expect(harness.at()).toBe('/devices');
	});

	it('cold open on a later step of a restored run: the in-app Back shows the step before in the same entry, and Back leaves', async () => {
		const harness = setup({ preloadedState: running('battery'), entries: ['/home', '/troubleshoot/battery'] });
		await harness.load();

		await harness.send(flowBack({ flowId }));

		expect(harness.at()).toBe('/troubleshoot/triage');
		expect(arrivedBy(harness)).toBe('REPLACE');
		await harness.back();
		expect(harness.at()).toBe('/home');
	});

	it('a step address opened cold with no saved run starts at the first step', async () => {
		const harness = setup({ entries: ['/troubleshoot/update'] });

		await harness.load();

		expect(flow(harness)).toMatchObject({ status: 'active', currentStep: 'triage' });
		expect(entry(harness)).toMatchObject({ pathname: '/troubleshoot/triage', state: { trail: [], behind: false } });
	});
});
