import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { useAppDispatch } from '@/store';
import { setLocation } from '@/store/router/router.actions';

/** The bridge from the router to the store. Each new location goes to the store as one `setLocation`,
 *  and the listeners decide what the address asks for. The App root calls it one time. */
export function useLocationBridge(): void {
	const dispatch = useAppDispatch();
	const location = useLocation();
	useEffect(() => {
		dispatch(setLocation({ location }));
	}, [dispatch, location]);
}
