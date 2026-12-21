import { driver } from './driver';
import type { MonitoringTags, ReportDetails } from './types';

export type { MonitoringDriver, MonitoringTags, Report, ReportDetails } from './types';

/** Report an error: an exception the app caught and recovered from. */
export function reportError(where: string, error: unknown, details?: ReportDetails): void {
	const message = error instanceof Error ? error.message : String(error);
	try {
		driver.report({ where, message, error, details });
	} catch {
		// Monitoring is never allowed to break the app.
	}
}

/** Merge tags into the monitoring context carried by every later report. */
export function setMonitoringContext(tags: MonitoringTags): void {
	try {
		driver.setContext(tags);
	} catch {
		// Monitoring is never allowed to break the app.
	}
}
