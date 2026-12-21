import type { Location } from 'react-router-dom';

export interface RouterState {
	/** The router's current location, or null before the first navigation. */
	location: Location | null;
}

export interface SetLocationPayload {
	/** The location the router just navigated to. */
	location: Location;
}
