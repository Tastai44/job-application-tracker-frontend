import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { renderWithProviders } from '@/test/renderWithProviders';
import { COLOR_MODE_STORAGE_KEY } from '@/theme/theme';

import { ThemeModeMenu, ThemeModeSelector } from './ThemeModeControls';

describe('ThemeModeMenu', () => {
  it('follows the system setting until the user picks a theme', () => {
    renderWithProviders(<ThemeModeMenu />);
    expect(screen.getByRole('button', { name: 'Theme: System' })).toBeInTheDocument();
  });

  it('switches to dark mode and remembers it', async () => {
    const user = userEvent.setup();
    renderWithProviders(<ThemeModeMenu />);

    await user.click(screen.getByRole('button', { name: 'Theme: System' }));
    await user.click(screen.getByRole('menuitemradio', { name: 'Dark' }));

    await waitFor(() => {
      expect(document.documentElement).toHaveClass('dark');
    });
    expect(window.localStorage.getItem(COLOR_MODE_STORAGE_KEY)).toBe('dark');
    expect(screen.getByRole('button', { name: 'Theme: Dark' })).toBeInTheDocument();
  });

  it('marks the active choice in the menu', async () => {
    window.localStorage.setItem(COLOR_MODE_STORAGE_KEY, 'light');
    const user = userEvent.setup();
    renderWithProviders(<ThemeModeMenu />);

    await user.click(screen.getByRole('button', { name: 'Theme: Light' }));

    expect(screen.getByRole('menuitemradio', { name: 'Light' })).toHaveAttribute('aria-checked', 'true');
    expect(screen.getByRole('menuitemradio', { name: 'Dark' })).toHaveAttribute('aria-checked', 'false');
  });
});

describe('ThemeModeSelector', () => {
  it('selects a theme and ignores clicks on the active option', async () => {
    const user = userEvent.setup();
    renderWithProviders(<ThemeModeSelector />);

    const dark = screen.getByRole('button', { name: 'Dark' });
    await user.click(dark);
    expect(dark).toHaveAttribute('aria-pressed', 'true');

    await user.click(dark);
    expect(dark).toHaveAttribute('aria-pressed', 'true');
    expect(window.localStorage.getItem(COLOR_MODE_STORAGE_KEY)).toBe('dark');
  });
});
