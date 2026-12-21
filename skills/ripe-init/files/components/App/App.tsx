import { Outlet } from 'react-router-dom';
import { useLocationBridge } from '@/hooks/useLocationBridge';
import { AppWrapper } from './App.styled';

export function App() {
	// ═══ SETUP ═══
	useLocationBridge();

	// ═══ RETURN ═══
	return (
		<AppWrapper>
			<Outlet />
		</AppWrapper>
	);
}
