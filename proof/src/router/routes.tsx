import type { RouteObject } from 'react-router-dom';
import { App } from '@/components/App';
import { Capture } from '@/components/Capture';
import { DevicePage } from '@/components/DevicePage';
import { DevicesPage } from '@/components/DevicesPage';
import { Troubleshoot } from '@/components/Troubleshoot';

export const routes: RouteObject[] = [
	{
		path: '/',
		element: <App />,
		children: [
			{ path: 'devices', element: <DevicesPage /> },
			{ path: 'devices/:deviceId', element: <DevicePage /> },
			// the splat matches the root, every step, and the result address of the journey
			{ path: 'devices/:deviceId/capture/*', element: <Capture /> },
			{ path: 'troubleshoot/*', element: <Troubleshoot /> },
		],
	},
];
