import type { FailurePayload } from '@/store/failure';

export type FlowStatus = 'idle' | 'active' | 'completed' | 'cancelled';

/** One declared journey: where it is, and what each step produced. */
export interface FlowInstance {
	/** Where the journey is in its life. */
	status: FlowStatus;
	/** Ordered milestone ids. */
	steps: string[];
	/** Written only by flowStart's reset and by flowSetCurrent. */
	currentStep: string | null;
	/** What each step produced, keyed by step id. */
	data: Record<string, Record<string, unknown>>;
	/** The id of the one entity this run is about, or null when the journey is not about an entity. */
	entity: string | null;
}

export interface FlowsState {
	/** The key of each declared flow, in declaration order. */
	items: string[];
	/** Each declared flow by id. */
	byId: Record<string, FlowInstance>;
}

export interface FlowIdPayload {
	/** The flow the action is for. */
	flowId: string;
}

export interface FlowStartPayload {
	/** The flow the action is for. */
	flowId: string;
	/** The id of the entity the new run is about. Left out by a journey that is not about an entity. */
	entity?: string;
}

export interface FlowSetCurrentPayload {
	/** The flow the action is for. */
	flowId: string;
	/** The step to make current. */
	step: string;
}

export interface FlowGotoPayload {
	/** The flow the action is for. */
	flowId: string;
	/** The step that was asked for; the brain decides whether to go. */
	step: string;
}

export interface FlowGateFailurePayload extends FailurePayload {
	/** The flow whose gate could not ask its question. */
	flowId: string;
	/** The gate step. */
	step: string;
}

export interface SetStepDataPayload {
	/** The flow the action is for. */
	flowId: string;
	/** The step whose data changes. */
	step: string;
	/** Fields merged into that step's data. */
	patch: Record<string, unknown>;
}
