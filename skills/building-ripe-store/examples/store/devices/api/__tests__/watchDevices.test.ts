import { beforeEach, describe, expect, it, vi } from 'vitest';
import { openFeed } from '@/lib/modules/deviceFeed';
import { DEVICE_EVENT } from '../../types';
import { watchDevices } from '../watchDevices';

vi.mock('@/lib/modules/deviceFeed', () => ({ openFeed: vi.fn(), closeFeed: vi.fn() }));

/** Opens the watch and gives the function that the feed calls with each message. */
function watch() {
	const onEvent = vi.fn();
	const onError = vi.fn();
	watchDevices(onEvent, onError);
	const [url, onMessage] = vi.mocked(openFeed).mock.calls[0];
	return { url, onMessage, onEvent, onError };
}

beforeEach(() => {
	vi.clearAllMocks();
});

describe('watchDevices', () => {
	it('opens the feed of the devices', () => {
		expect(watch().url).toBe('/api/devices/feed');
	});

	it('gives each event in the terms of the app', () => {
		const { onMessage, onEvent, onError } = watch();
		onMessage({ seq: 3, type: 'seen', deviceId: 'd1', timestamp: 5000 });
		expect(onEvent).toHaveBeenCalledWith({ sequence: 3, kind: DEVICE_EVENT.seen, deviceId: 'd1', at: 5000 });
		expect(onError).not.toHaveBeenCalled();
	});

	it('gives an error for a message that is not an event', () => {
		const { onMessage, onEvent, onError } = watch();
		onMessage(null);
		onMessage({ seq: 4, type: 'renamed', deviceId: 'd1', timestamp: 5000 });
		expect(onEvent).not.toHaveBeenCalled();
		expect(onError).toHaveBeenCalledTimes(2);
		expect(onError).toHaveBeenCalledWith(new Error('watchDevices: the message is not an event'));
	});
});
