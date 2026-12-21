/** The id this journey is declared under in `flows.reducer.ts`. */
export const CLEANUP_FLOW_ID = 'cleanup';

/** The steps of the journey, as declared in `flows.reducer.ts`. */
export const STEP = {
	select: 'select',
	cleaning: 'cleaning',
	summary: 'summary',
} as const;

/** The kinds of files a cleanup can remove. */
export const CLEANUP_TARGETS = ['cache', 'downloads', 'logs'] as const;

export type CleanupTarget = (typeof CLEANUP_TARGETS)[number];

/** One target of the list that the select step shows. */
export interface CleanupOption {
	target: CleanupTarget;
	/** True when the user chose this target. */
	selected: boolean;
}

export interface TargetTogglePayload {
	/** The target the user tapped. */
	target: string;
}
