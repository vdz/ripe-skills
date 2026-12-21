import { journeyPath, matchJourneyPath } from '@/lib/utils/journeyPath';
import type { JourneyMatch } from '@/lib/utils/journeyPath';
import type { FlowInstance } from '@/store/flows/types';

// The device id is part of the address: /devices/<deviceId>/capture/<step>
const CAPTURE = /^\/devices\/([^/]+)\/capture(?:\/.*)?$/;

const rootOf = (deviceId: string) => `/devices/${deviceId}/capture`;

/** What a pathname names in the capture journey, with the device it is about, or null for the address of another screen. */
export function matchCapturePath(pathname: string, steps: string[]): JourneyMatch | null {
	const deviceId = CAPTURE.exec(pathname)?.[1];
	return deviceId === undefined ? null : matchJourneyPath(rootOf(deviceId), pathname, steps, deviceId);
}

/** The address that shows the capture flow as it is, for the device the run is about. */
export function capturePath(flow: FlowInstance): string {
	return journeyPath(rootOf(flow.entity ?? ''), flow);
}
