import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { closeFeed, openFeed } from '../deviceFeed';

/** The connections that the module opened, the newest last. */
let opened: FakeEventSource[] = [];

class FakeEventSource extends EventTarget {
	closed = false;
	constructor(readonly url: string) {
		super();
		opened.push(this);
	}
	close(): void {
		this.closed = true;
	}
	send(data: unknown): void {
		this.dispatchEvent(new MessageEvent('message', { data }));
	}
}

beforeEach(() => {
	opened = [];
	vi.stubGlobal('EventSource', FakeEventSource);
});

afterEach(() => {
	closeFeed();
	vi.unstubAllGlobals();
});

describe('deviceFeed', () => {
	it('gives the JSON value of each message', () => {
		const onMessage = vi.fn();
		openFeed('/feed', onMessage);
		opened[0].send('{"seq":1}');
		expect(onMessage).toHaveBeenCalledWith({ seq: 1 });
	});

	it('gives null for a message that is not JSON', () => {
		const onMessage = vi.fn();
		openFeed('/feed', onMessage);
		opened[0].send('not json');
		expect(onMessage).toHaveBeenCalledWith(null);
	});

	it('uses the open feed when it is opened again', () => {
		openFeed('/feed', vi.fn());
		openFeed('/feed', vi.fn());
		expect(opened).toHaveLength(1);
	});

	it('closes the feed, and a later open makes a new one', () => {
		openFeed('/feed', vi.fn());
		closeFeed();
		expect(opened[0].closed).toBe(true);
		openFeed('/feed', vi.fn());
		expect(opened).toHaveLength(2);
	});
});
