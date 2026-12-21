import type { RouteObject } from 'react-router-dom';
import { App } from '@/components/App';

export const routes: RouteObject[] = [
	{
		path: '/',
		element: <App />,
		children: [
			// Add page routes here
		],
	},
];
