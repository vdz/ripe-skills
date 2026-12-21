import { useDispatch, useSelector } from 'react-redux';
import type { RootState, AppDispatch } from './store';

export { makeStore } from './store';
export type { AppStore, RootState, AppDispatch } from './store';

/** Typed `useDispatch`, so a thunk-free dispatch still narrows action creators. */
export const useAppDispatch = () => useDispatch<AppDispatch>();

/** Typed `useSelector`, so selectors read a known state shape. */
export const useAppSelector = <T>(selector: (state: RootState) => T): T =>
	useSelector(selector);
