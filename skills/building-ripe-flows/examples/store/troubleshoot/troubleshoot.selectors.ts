import { createSelector } from '@reduxjs/toolkit';
import { batteryScreen, connectivityScreen } from '@/lib/utils/troubleshoot/decide';
import { selectStepData } from '@/store/flows/flows.selectors';
import type { RootState } from '@/store';
import { STEP, SYMPTOMS, TROUBLESHOOT_FLOW_ID } from './types';
import type { BatteryScreen, ConnectivityScreen, Symptom, TroubleshootReport } from './types';

// Step data is stored as unknown values. Each selector here reads one value and gives it its type,
// so every reader gets a typed value and no reader casts.

const stepData = (state: RootState, step: string) => selectStepData(state, TROUBLESHOOT_FLOW_ID, step);
const booleanOrNull = (value: unknown): boolean | null => (typeof value === 'boolean' ? value : null);
const numberOrNull = (value: unknown): number | null => (typeof value === 'number' ? value : null);
const stringOrNull = (value: unknown): string | null => (typeof value === 'string' ? value : null);

export const selectSymptom = (state: RootState): Symptom | null => {
	const value = stepData(state, STEP.triage).symptom;
	return SYMPTOMS.find((symptom) => symptom === value) ?? null;
};

export const selectDrainsFast = (state: RootState): boolean | null => booleanOrNull(stepData(state, STEP.battery).drainsFast);

export const selectOnline = (state: RootState): boolean | null => booleanOrNull(stepData(state, STEP.connectivity).online);

export const selectConnectivityFailed = (state: RootState): boolean => stepData(state, STEP.connectivity).failed === true;

export const selectFreedGB = (state: RootState): number | null => numberOrNull(stepData(state, STEP.storage).freedGB);

export const selectUpdateInstalled = (state: RootState): boolean => stepData(state, STEP.update).installed === true;

/** The id of the install that the server holds for this run, or null when it holds none. The tap stores it; the entry of the step reads it. */
export const selectUpdateInstallId = (state: RootState): string | null => stringOrNull(stepData(state, STEP.update).installId);

/** True while the install is in flight: the step shows that, and a second tap does nothing. */
export const selectUpdateInstalling = (state: RootState): boolean => stepData(state, STEP.update).installing === true;

export const selectUpdateFailed = (state: RootState): boolean => stepData(state, STEP.update).failed === true;

/** The screen of the battery step. The component maps the name to JSX and decides nothing. */
export const selectBatteryScreen = (state: RootState): BatteryScreen => batteryScreen(selectDrainsFast(state));

/** The screen of the connectivity step. The component maps the name to JSX and decides nothing. */
export const selectConnectivityScreen = (state: RootState): ConnectivityScreen => connectivityScreen(selectOnline(state), selectConnectivityFailed(state));

/** True when the check has a result, online or offline: the user can go on. */
export const selectConnectivityChecked = (state: RootState): boolean => {
	const screen = selectConnectivityScreen(state);
	return screen === 'online' || screen === 'offline';
};

/** The report the summary step shows. It builds a new object, so it is memoised. */
export const selectReport = createSelector(
	[selectSymptom, selectDrainsFast, selectOnline, selectFreedGB, selectUpdateInstalled],
	(symptom, drainsFast, online, freedGB, updated): TroubleshootReport => ({ symptom, drainsFast, online, freedGB, updated }),
);

// The feature's own state. It is not step data: it stays when a new run starts.

/** The symptom the user chose in the last run, or null before the first answer. */
export const selectLastSymptom = (state: RootState): Symptom | null => state.troubleshoot.lastSymptom;
