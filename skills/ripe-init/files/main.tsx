import React from 'react';
import ReactDOM from 'react-dom/client';
import { Provider } from 'react-redux';
import { RouterProvider } from 'react-router-dom';
import { makeStore } from '@/store';
import { createAppRouter } from '@/router/router';
import { GlobalStyle } from '@/components/GlobalStyle';
import { appStarted } from '@/store/app/app.actions';

const router = createAppRouter();
const store = makeStore(router);
store.dispatch(appStarted());

ReactDOM.createRoot(document.getElementById('root')!).render(
	<React.StrictMode>
		<Provider store={store}>
			<GlobalStyle />
			<RouterProvider router={router} />
		</Provider>
	</React.StrictMode>
);
