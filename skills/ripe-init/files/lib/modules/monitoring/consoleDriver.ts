import { isDevBuild } from '@/config';
import type { MonitoringDriver, MonitoringTags } from './types';

let context: MonitoringTags = {};

/** The driver a new app starts with: prints reports during development, sends them nowhere. */
export const consoleDriver: MonitoringDriver = {
	report(report) {
		if (!isDevBuild) return;
		console.warn(`[monitoring] ${report.kind} at ${report.where}: ${report.message}`, {
			level: report.level,
			group: report.group,
			details: report.details,
			error: report.error,
			context,
		});
	},
	setContext(tags) {
		context = { ...context, ...tags };
	},
};
