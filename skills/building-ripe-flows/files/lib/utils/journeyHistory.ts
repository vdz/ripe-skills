/** What every history entry a journey writes records in the router's location `state`. The browser keeps
 *  it for each entry, so an entry reached by Back, Forward or a refresh still carries its own record. */
export interface JourneyEntry {
	/** The steps that the journey's entries behind this one show, oldest first. */
	trail: string[];
	/** The journey was opened from a page of the app, so that page lies behind the journey's first entry. */
	behind: boolean;
}

/** Whether `state` is a record a journey wrote. */
export function isJourneyEntry(state: unknown): state is JourneyEntry {
	return typeof state === 'object' && state !== null && 'trail' in state && Array.isArray(state.trail);
}

/** The steps the journey's entries behind this one show, oldest first. An entry with no record has none. */
export function journeyTrail(state: unknown): string[] {
	return isJourneyEntry(state) ? state.trail : [];
}

/** Whether the page the journey was opened from lies behind its first entry. An entry with no record: false. */
export function journeyBehind(state: unknown): boolean {
	return isJourneyEntry(state) && state.behind === true;
}

/** The record of the journey's first entry. */
export function startEntry(behind: boolean): JourneyEntry {
	return { trail: [], behind };
}

/** The record of the entry a step move pushes on top of an entry whose record is `state` and which shows `shown`. */
export function stepEntry(state: unknown, shown: string): JourneyEntry {
	return { trail: [...journeyTrail(state), shown], behind: journeyBehind(state) };
}

/** How many entries back the nearest entry that shows `step` is, or 0 when no entry behind this one shows it. */
export function entriesBackTo(state: unknown, step: string): number {
	const trail = journeyTrail(state);
	const at = trail.lastIndexOf(step);
	return at < 0 ? 0 : trail.length - at;
}
