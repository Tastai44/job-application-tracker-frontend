import { useCallback, useEffect, useRef } from 'react';
import { useBlocker } from 'react-router';

import { ConfirmDialog } from '@/components/feedback/ConfirmDialog';

/**
 * Asks before leaving a form with unsaved changes: in-app navigation shows a dialog, and closing or reloading
 * the tab shows the browser's own prompt. Render `dialog` anywhere in the form's page.
 *
 * Call `allowNavigation()` right before navigating away on purpose (e.g. after saving). It takes effect
 * immediately, whereas a state change would only reach the blocker after the next render, too late for a
 * navigation started in the same handler.
 */
export function useUnsavedChangesGuard(when: boolean) {
  const allowed = useRef(false);
  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) =>
      when && !allowed.current && currentLocation.pathname !== nextLocation.pathname,
  );

  useEffect(() => {
    if (!when) return;
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      if (allowed.current) return;
      event.preventDefault();
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => {
      window.removeEventListener('beforeunload', onBeforeUnload);
    };
  }, [when]);

  const allowNavigation = useCallback(() => {
    allowed.current = true;
  }, []);

  const dialog = (
    <ConfirmDialog
      open={blocker.state === 'blocked'}
      title="Discard your changes?"
      description="You have changes that haven't been saved. If you leave now, they'll be lost."
      confirmLabel="Discard changes"
      cancelLabel="Keep editing"
      destructive
      onConfirm={() => {
        blocker.proceed?.();
      }}
      onClose={() => {
        blocker.reset?.();
      }}
    />
  );

  return { dialog, allowNavigation };
}
