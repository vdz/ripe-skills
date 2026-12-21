import React from 'react';
import ReactDOM from 'react-dom/client';
import { Provider } from 'react-redux';
import { RouterProvider } from 'react-router-dom';
import { makeStore } from '@/store';
import { createAppRouter } from '@/router/router';
import { GlobalStyle } from '@/components/GlobalStyle';
import { appStarted } from '@/store/app/app.actions';
import { connectPersistence, readSnapshot } from '@/lib/modules/persistence';
import { stateRestore } from '@/store/snapshot/snapshot.actions';

const router = createAppRouter();
const store = makeStore(router);
// local persistence is on: the state that this build saved comes back, branch by branch, and the module saves the whole state from here on.
store.dispatch(stateRestore(readSnapshot()));
connectPersistence(store, { saveEveryMs: 10_000 });
store.dispatch(appStarted());

ReactDOM.createRoot(document.getElementById('root')!).render(
	<React.StrictMode>
		<Provider store={store}>
			<GlobalStyle />
			<RouterProvider router={router} />
		</Provider>
	</React.StrictMode>
);
