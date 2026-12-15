import '@fontsource-variable/inter';

import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

import { App } from './App';
import { AppProviders } from './app/providers';
import { createAppRouter } from './app/router';
import { makeStore } from './app/store';
import { startSession } from './services/auth/bootstrap';

const container = document.getElementById('root');
if (!container) throw new Error('Root element #root is missing from index.html.');

const store = makeStore();
// Restore the session from the HttpOnly refresh cookie (if any) while the first route's code loads.
startSession(store);
const router = createAppRouter();

createRoot(container).render(
  <StrictMode>
    <AppProviders store={store}>
      <App router={router} />
    </AppProviders>
  </StrictMode>,
);
