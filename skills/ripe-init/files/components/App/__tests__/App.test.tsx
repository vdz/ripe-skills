// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { Provider } from 'react-redux';
import { RouterProvider, createMemoryRouter } from 'react-router-dom';
import { makeStore } from '@/store';
import { settle } from '@/store/__tests__/settle';
import { App } from '@/components/App';

afterEach(cleanup);

describe('App', () => {
	it('shows the screen of the address and gives the location to the store', async () => {
		const router = createMemoryRouter(
			[{ path: '/', element: <App />, children: [{ index: true, element: <p data-testid="home">home screen</p> }] }],
			{ initialEntries: ['/'] },
		);
		const store = makeStore(router);

		render(
			<Provider store={store}>
				<RouterProvider router={router} />
			</Provider>,
		);
		await settle();

		expect(screen.getByTestId('home')).toHaveTextContent('home screen');
		expect(store.getState().router.location?.pathname).toBe('/');
		expect(store.getState().app.loaded).toBe(true);
	});
});
