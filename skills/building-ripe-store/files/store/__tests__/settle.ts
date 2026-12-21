/** Waits until the listeners that an action started have finished their turns, router moves included.
 *  A listener that waits on a timer or on a mocked api function needs that timer or mock resolved first. */
export async function settle(): Promise<void> {
	for (let turn = 0; turn < 12; turn += 1) {
		await new Promise((resolve) => setTimeout(resolve, 0));
	}
}
