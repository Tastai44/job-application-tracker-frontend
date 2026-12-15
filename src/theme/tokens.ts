/**
 * Design tokens. One restrained accent (indigo), neutral surfaces, and semantic colours reserved for meaning
 * (success, warning, error, info). Text colours meet WCAG AA contrast on their backgrounds in both schemes.
 */
export const fontFamily =
  '"Inter Variable", Inter, system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif';

export const radius = {
  /** Inputs, buttons, chips. */
  sm: 6,
  /** Cards, dialogs, menus: the MUI `shape.borderRadius` base. */
  md: 8,
} as const;

export const lightPalette = {
  primary: { main: '#4F46E5', light: '#6366F1', dark: '#4338CA', contrastText: '#FFFFFF' },
  secondary: { main: '#475569', light: '#64748B', dark: '#334155', contrastText: '#FFFFFF' },
  success: { main: '#15803D', contrastText: '#FFFFFF' },
  warning: { main: '#B45309', contrastText: '#FFFFFF' },
  error: { main: '#B91C1C', contrastText: '#FFFFFF' },
  info: { main: '#0369A1', contrastText: '#FFFFFF' },
  background: { default: '#F7F8FA', paper: '#FFFFFF' },
  text: { primary: '#111827', secondary: '#4B5563', disabled: '#9CA3AF' },
  divider: '#E5E7EB',
} as const;

export const darkPalette = {
  primary: { main: '#818CF8', light: '#A5B4FC', dark: '#6366F1', contrastText: '#0B0D12' },
  secondary: { main: '#94A3B8', light: '#CBD5E1', dark: '#64748B', contrastText: '#0B0D12' },
  success: { main: '#4ADE80', contrastText: '#0B0D12' },
  warning: { main: '#FBBF24', contrastText: '#0B0D12' },
  error: { main: '#F87171', contrastText: '#0B0D12' },
  info: { main: '#38BDF8', contrastText: '#0B0D12' },
  background: { default: '#0F1115', paper: '#171A21' },
  text: { primary: '#E5E7EB', secondary: '#9CA3AF', disabled: '#6B7280' },
  divider: '#272C36',
} as const;
