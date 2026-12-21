import type { AppRouter } from '@/router/types';

/** Resolves when the router is no longer on the entry whose location key is `key`. `router.navigate(-n)`
 *  can return before the browser has gone back, so a listener that writes after a go-back waits for this. */
export function leftEntry(router: AppRouter, key: string): Promise<void> {
	return new Promise((resolve) => {
		if (router.state.location.key !== key) {
			resolve();
			return;
		}
		const unsubscribe = router.subscribe((state) => {
			if (state.location.key === key) return;
			unsubscribe();
			resolve();
		});
	});
}
