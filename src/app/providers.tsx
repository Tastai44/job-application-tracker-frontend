import CssBaseline from '@mui/material/CssBaseline';
import { ThemeProvider } from '@mui/material/styles';
import { AdapterDateFns } from '@mui/x-date-pickers/AdapterDateFns';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { enAU } from 'date-fns/locale';
import { SnackbarProvider } from 'notistack';
import { type ReactNode } from 'react';
import { Provider as ReduxProvider } from 'react-redux';

import { COLOR_MODE_STORAGE_KEY, theme } from '@/theme/theme';

import type { AppStore } from './store';

interface AppProvidersProps {
  store: AppStore;
  children: ReactNode;
}

/**
 * Every app-wide context in one place, in dependency order. Tests render through the same providers
 * (see src/test/renderWithProviders.tsx) so they exercise the real theme, store and date adapter.
 *
 * Dates use the en-AU locale (dd/MM/yyyy), matching the backend's AUD salary default.
 */
export function AppProviders({ store, children }: AppProvidersProps) {
  return (
    <ReduxProvider store={store}>
      <ThemeProvider theme={theme} defaultMode="system" modeStorageKey={COLOR_MODE_STORAGE_KEY} noSsr>
        <CssBaseline enableColorScheme />
        <LocalizationProvider dateAdapter={AdapterDateFns} adapterLocale={enAU}>
          <SnackbarProvider
            maxSnack={3}
            autoHideDuration={5000}
            anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
            preventDuplicate
          >
            {children}
          </SnackbarProvider>
        </LocalizationProvider>
      </ThemeProvider>
    </ReduxProvider>
  );
}
