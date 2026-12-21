/** The monitoring context: tags carried by every later report. `release` comes from the driver. */
export interface MonitoringTags {
	route?: string;
	flow?: string;
	step?: string;
	release?: string;
}

/** What helps an engineer act on a report: ids, attempt counts, a status code. Never customer data. */
export type ReportDetails = Record<string, unknown>;

/** One report, as the seam hands it to the driver. */
export interface Report {
	/** Where it happened, as `<feature>/<function>` — e.g. `products/fetchProducts`. */
	where: string;
	/** The message of the caught exception. */
	message: string;
	/** The caught exception. */
	error: unknown;
	details?: ReportDetails;
}

/** The vendor implementation behind the seam. Swapping it changes no call site. */
export interface MonitoringDriver {
	report(report: Report): void;
	/** Merge these tags into the monitoring context. */
	setContext(tags: MonitoringTags): void;
}
