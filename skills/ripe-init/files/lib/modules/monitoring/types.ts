/** The monitoring context: tags carried by every later report. `release` comes from the driver. */
export interface MonitoringTags {
	route?: string;
	flow?: string;
	step?: string;
	release?: string;
}

/** What helps an engineer act on a report: ids, attempt counts, a status code. Never customer data. */
export type ReportDetails = Record<string, unknown>;

export const REPORT_KINDS = {
	error: 'error',
	failure: 'failure',
	unexpected: 'unexpected',
} as const;

export type ReportKind = (typeof REPORT_KINDS)[keyof typeof REPORT_KINDS];

export const REPORT_LEVELS = {
	error: 'error',
	warning: 'warning',
} as const;

export type ReportLevel = (typeof REPORT_LEVELS)[keyof typeof REPORT_LEVELS];

/** One report, as the seam hands it to the driver. */
export interface Report {
	kind: ReportKind;
	/** An unexpected state goes out at warning level, so it never pages anyone. */
	level: ReportLevel;
	/** Where it happened, as `<feature>/<function>` — e.g. `products/fetchProducts`. */
	where: string;
	/** A failure's reason, an unexpected state's message, or an error's message. */
	message: string;
	/** The caught exception. Error reports only. */
	error?: unknown;
	details?: ReportDetails;
	/** What the backend groups this report by. A failure is grouped by `[where, reason]`, so one
	 *  broken call is one issue. Empty leaves grouping to the driver (an error groups by its stack). */
	group: string[];
}

/** The vendor implementation behind the seam. Swapping it changes no call site. */
export interface MonitoringDriver {
	report(report: Report): void;
	/** Merge these tags into the monitoring context. */
	setContext(tags: MonitoringTags): void;
}
