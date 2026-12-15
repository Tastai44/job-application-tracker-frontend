import { combineReducers, configureStore, createListenerMiddleware } from '@reduxjs/toolkit';
import { setupListeners } from '@reduxjs/toolkit/query';

import { baseApi } from '@/services/api/baseApi';
import { authReducer, sessionEnded } from '@/services/auth/authSlice';

/**
 * Server state lives in the RTK Query cache (`api`); the session (`auth`) is the only client state slice so far.
 * Keep UI-only state in components unless several distant components share it.
 */
const rootReducer = combineReducers({
  auth: authReducer,
  [baseApi.reducerPath]: baseApi.reducer,
});

export type RootState = ReturnType<typeof rootReducer>;

/** A factory rather than a singleton, so every test gets an isolated store. `main.tsx` creates the app's one. */
export function makeStore(preloadedState?: Partial<RootState>) {
  // When a session ends, drop every cached response: the next user must never see the previous user's data.
  const listener = createListenerMiddleware();
  listener.startListening({
    actionCreator: sessionEnded,
    effect: (_action, api) => {
      api.dispatch(baseApi.util.resetApiState());
    },
  });

  const store = configureStore({
    reducer: rootReducer,
    preloadedState,
    middleware: (getDefaultMiddleware) =>
      getDefaultMiddleware().prepend(listener.middleware).concat(baseApi.middleware),
  });
  // Enables refetchOnFocus / refetchOnReconnect.
  setupListeners(store.dispatch);
  return store;
}

export type AppStore = ReturnType<typeof makeStore>;
export type AppDispatch = AppStore['dispatch'];
