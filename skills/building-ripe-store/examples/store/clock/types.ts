export interface ClockState {
	/** The time now, in ms. The clock listener writes it. Each value on the screen that changes with time reads it. */
	now: number;
	/** How long the clock waits between two ticks, in ms. */
	tickMs: number;
}

export interface ClockTickedPayload {
	now: number;
}
