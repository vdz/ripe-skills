let source: EventSource | null = null;

/** Opens the feed at `url`, and calls `onMessage` with the JSON value of each message, until `closeFeed`.
 *  A message that is not JSON arrives as null. Safe to call again: an open feed is used as it is.
 *  The browser connects again by itself after the connection drops. */
export function openFeed(url: string, onMessage: (value: unknown) => void): void {
	if (source !== null) return;
	source = new EventSource(url);
	source.addEventListener('message', (message: MessageEvent<unknown>) => onMessage(parse(message.data)));
}

/** Closes the feed. Safe to call when it is closed. */
export function closeFeed(): void {
	if (source !== null) source.close();
	source = null;
}

// ── HELPERS ─────────────────────────────────────────────────────

function parse(data: unknown): unknown {
	if (typeof data !== 'string') return null;
	try {
		return JSON.parse(data);
	} catch {
		// not JSON: the caller gets null and decides
		return null;
	}
}
