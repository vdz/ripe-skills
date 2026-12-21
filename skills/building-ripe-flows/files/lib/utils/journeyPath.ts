import type { FlowInstance } from '@/store/flows/types';

/** What a pathname names inside a journey. */
export interface JourneyMatch {
	/** The pathname is the journey's root address: it starts a run, or returns to the run in progress. */
	entry: boolean;
	/** The step the pathname names, or null when it names none. */
	step: string | null;
	/** The id of the entity the pathname names, or null for a journey that is not about an entity. */
	entity: string | null;
}

/** Reads a pathname of the one format `<root>`, `<root>/<step>`. Null: the pathname is not under `root`. */
export function matchJourneyPath(root: string, pathname: string, steps: string[], entity: string | null = null): JourneyMatch | null {
	const trimmed = pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname;
	if (trimmed !== root && !trimmed.startsWith(`${root}/`)) return null;
	const segment = trimmed.slice(root.length + 1);
	return { entry: trimmed === root, step: steps.includes(segment) ? segment : null, entity };
}

/** The one address that shows a flow as it is: `<root>/<step>` while it runs, `<root>/result` after it is done,
 *  `<root>/cancelled` after a cancel, and `root` before a start. */
export function journeyPath(root: string, flow: FlowInstance): string {
	if (flow.status === 'completed') return `${root}/result`;
	if (flow.status === 'cancelled') return `${root}/cancelled`;
	return flow.currentStep === null ? root : `${root}/${flow.currentStep}`;
}
