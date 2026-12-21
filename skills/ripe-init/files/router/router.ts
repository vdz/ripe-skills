import { createBrowserRouter } from 'react-router-dom';
import { routes } from './routes';
import type { AppRouter } from './types';

/** The app's router. Made once, in main.tsx, before the store. */
export function createAppRouter(): AppRouter {
	return createBrowserRouter(routes);
}
