import type { createBrowserRouter } from 'react-router-dom';

/** The app's router: the browser one in the app, a memory one in a test. Both are
 *  the same data router, so a listener navigates either the same way. */
export type AppRouter = ReturnType<typeof createBrowserRouter>;
