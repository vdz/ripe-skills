import { STEP } from '@/store/troubleshoot/types';
import type { BatteryScreen, ConnectivityScreen, Symptom } from '@/store/troubleshoot/types';

/** The step after triage: the check for the symptom. An unsure user gets every check, so the first one. */
export function routeFromTriage(symptom: Symptom): string {
	return symptom === 'unsure' ? STEP.battery : STEP[symptom];
}

/** The step after a check. An unsure user gets the next declared step; a user with one symptom goes on to the update. */
export function afterCheck(symptom: Symptom | null, step: string, steps: string[]): string {
	if (symptom !== 'unsure') return STEP.update;
	return steps[steps.indexOf(step) + 1] ?? STEP.update;
}

/** The screen of the battery step for the answer it holds. */
export function batteryScreen(drainsFast: boolean | null): BatteryScreen {
	if (drainsFast === null) return 'question';
	return drainsFast ? 'advice' : 'healthy';
}

/** The screen of the connectivity step for the result it holds. */
export function connectivityScreen(online: boolean | null, failed: boolean): ConnectivityScreen {
	if (failed) return 'failed';
	if (online === null) return 'checking';
	return online ? 'online' : 'offline';
}
