// @vitest-environment jsdom
import { StrictMode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { useStartOnActivation } from '@/hooks/useStartOnActivation';

afterEach(cleanup);

interface PreviewProps {
	/** The step is the current one: the element is on screen. */
	active: boolean;
	/** The work to start on the element. */
	start: (element: HTMLVideoElement) => () => void;
}

/** A step that shows its video only while it is the current one, as a step component does. */
function Preview({ active, start }: PreviewProps) {
	const videoRef = useStartOnActivation(start);
	return <div data-testid="preview">{active && <video data-testid="preview-video" ref={videoRef} />}</div>;
}

/** A `start` that counts, and returns a `stop` that counts. */
function work() {
	const stop = vi.fn();
	const start = vi.fn((_element: HTMLVideoElement) => stop);
	return { start, stop };
}

describe('useStartOnActivation', () => {
	it('a step that is not the current one starts nothing', () => {
		const { start } = work();

		render(<Preview active={false} start={start} />);

		expect(start).not.toHaveBeenCalled();
	});

	it('the work starts when the element appears, with the element', () => {
		const { start, stop } = work();

		render(<Preview active start={start} />);

		expect(start).toHaveBeenCalledTimes(1);
		expect(start).toHaveBeenCalledWith(screen.getByTestId('preview-video'));
		expect(stop).not.toHaveBeenCalled();
	});

	it('the work stops when the step is no longer the current one', () => {
		const { start, stop } = work();
		const { rerender } = render(<Preview active start={start} />);

		rerender(<Preview active={false} start={start} />);

		expect(stop).toHaveBeenCalledTimes(1);
	});

	it('the work starts again when the step becomes the current one again, while the component stays mounted', () => {
		const { start, stop } = work();
		const { rerender } = render(<Preview active start={start} />);
		rerender(<Preview active={false} start={start} />);

		rerender(<Preview active start={start} />);

		expect(start).toHaveBeenCalledTimes(2);
		expect(stop).toHaveBeenCalledTimes(1);
	});

	it('a render that changes nothing does not start the work again', () => {
		const { start, stop } = work();
		const { rerender } = render(<Preview active start={start} />);

		rerender(<Preview active start={start} />);
		rerender(<Preview active start={(_element: HTMLVideoElement) => () => undefined} />);

		expect(start).toHaveBeenCalledTimes(1);
		expect(stop).not.toHaveBeenCalled();
	});

	it('the work stops when the component leaves the screen', () => {
		const { start, stop } = work();
		const { unmount } = render(<Preview active start={start} />);

		unmount();

		expect(stop).toHaveBeenCalledTimes(1);
	});

	it('in StrictMode each start has its stop, and one start is left running', () => {
		const { start, stop } = work();

		render(
			<StrictMode>
				<Preview active start={start} />
			</StrictMode>,
		);

		expect(start.mock.calls.length - stop.mock.calls.length).toBe(1);
	});
});
