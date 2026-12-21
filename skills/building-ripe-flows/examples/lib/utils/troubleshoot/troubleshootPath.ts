import { journeyPath, matchJourneyPath } from '@/lib/utils/journeyPath';
import type { JourneyMatch } from '@/lib/utils/journeyPath';
import type { FlowInstance } from '@/store/flows/types';

const ROOT = '/troubleshoot';

/** What a pathname names in the troubleshoot journey, or null for the address of another screen. */
export function matchTroubleshootPath(pathname: string, steps: string[]): JourneyMatch | null {
	return matchJourneyPath(ROOT, pathname, steps);
}

/** The address that shows the troubleshoot flow as it is. */
export function troubleshootPath(flow: FlowInstance): string {
	return journeyPath(ROOT, flow);
}
