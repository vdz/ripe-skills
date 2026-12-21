import { useState } from 'react';

/** For work that needs a rendered element: a camera preview on its video, a drawing on its canvas.
 *  Put the returned ref on that element, and render the element only while the step is the current one.
 *  `start` runs each time the element appears, and returns the function that stops the work; that function runs when the element goes.
 *  `start` is the one from the first render. It must be safe to run again after its stop. */
export function useStartOnActivation<E extends Element>(start: (element: E) => () => void): (element: E | null) => void {
	const [ref] = useState(() => {
		let stop: (() => void) | null = null;
		return (element: E | null): void => {
			stop?.();
			stop = null;
			if (element !== null) stop = start(element);
		};
	});
	return ref;
}
