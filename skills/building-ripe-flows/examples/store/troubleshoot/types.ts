/** The id this journey is declared under in `flows.reducer.ts`. */
export const TROUBLESHOOT_FLOW_ID = 'troubleshoot';

/** The steps of the journey, as declared in `flows.reducer.ts`. */
export const STEP = {
	triage: 'triage',
	battery: 'battery',
	connectivity: 'connectivity',
	storage: 'storage',
	update: 'update',
	summary: 'summary',
} as const;

export const SYMPTOMS = ['battery', 'connectivity', 'storage', 'unsure'] as const;

/** What the user says is wrong. `unsure` runs every check. */
export type Symptom = (typeof SYMPTOMS)[number];

/** The screen the battery step shows. */
export type BatteryScreen = 'question' | 'advice' | 'healthy';

/** The screen the connectivity step shows. */
export type ConnectivityScreen = 'checking' | 'online' | 'offline' | 'failed';

/** What the summary step shows: one value from each step the run went through. */
export interface TroubleshootReport {
	/** What the user said is wrong, or null before the triage answer. */
	symptom: Symptom | null;
	/** The battery answer, or null when the run skipped the battery step. */
	drainsFast: boolean | null;
	/** The result of the connectivity check, or null when the run skipped it or it has no result. */
	online: boolean | null;
	/** The space the cleanup freed, in GB, or null when the user ran no cleanup. */
	freedGB: number | null;
	/** Whether the update was installed. */
	updated: boolean;
}

export interface TriageSubmitPayload {
	/** The symptom the user chose. */
	symptom: Symptom;
}

export interface RerunPayload {
	/** The step to enter again. Left out: the whole journey starts again. */
	step?: string;
}

/** The feature's own state. A journey keeps the results of its steps in the flow's data; this branch holds what outlives a run. */
export interface TroubleshootState {
	/** The symptom the user chose in the last run, or null before the first answer. */
	lastSymptom: Symptom | null;
}
