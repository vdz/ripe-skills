import { driver } from './driver';
import { REPORT_KINDS, REPORT_LEVELS } from './types';
import type { MonitoringTags, Report, ReportDetails } from './types';

export type { MonitoringDriver, MonitoringTags, Report, ReportDetails } from './types';

/** Report an error: a thrown exception, with its stack. The listener middleware's `onError` calls it. */
export function reportError(where: string, error: unknown, details?: ReportDetails): void {
	const message = error instanceof Error ? error.message : String(error);
	send({ kind: REPORT_KINDS.error, level: REPORT_LEVELS.error, where, message, error, details, group: [] });
}

/** Report a failure: a failure action the monitoring listener does not treat as expected. */
export function reportFailure(where: string, reason: string, details?: ReportDetails): void {
	send({ kind: REPORT_KINDS.failure, level: REPORT_LEVELS.error, where, message: reason, details, group: [where, reason] });
}

/** Report an unexpected state: one the journey should make impossible. Warning level. */
export function reportUnexpected(where: string, message: string, details?: ReportDetails): void {
	send({ kind: REPORT_KINDS.unexpected, level: REPORT_LEVELS.warning, where, message, details, group: [] });
}

/** Merge tags into the monitoring context carried by every later report. */
export function setMonitoringContext(tags: MonitoringTags): void {
	try {
		driver.setContext(tags);
	} catch {
		// Monitoring is never allowed to break the app.
	}
}

// ── HELPERS ─────────────────────────────────────────────────────

function send(report: Report): void {
	try {
		driver.report(report);
	} catch {
		// Monitoring is never allowed to break the app.
	}
}
