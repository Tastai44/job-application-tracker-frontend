/**
 * Keeps tabs of the app in step. Each tab holds its own in-memory access token, but they share the refresh cookie:
 * when one tab signs in or out, the others follow at once instead of at their next refresh.
 */
const CHANNEL_NAME = 'jat-session';

export type SessionEvent = 'signedIn' | 'signedOut';

function openChannel(): BroadcastChannel | null {
  return typeof BroadcastChannel === 'undefined' ? null : new BroadcastChannel(CHANNEL_NAME);
}

export function broadcastSession(event: SessionEvent) {
  const channel = openChannel();
  if (!channel) return;
  channel.postMessage(event);
  channel.close();
}

/** Calls `onEvent` when another tab signs in or out. Returns an unsubscribe function. */
export function subscribeToSessionEvents(onEvent: (event: SessionEvent) => void): () => void {
  const channel = openChannel();
  if (!channel) return () => undefined;
  channel.onmessage = ({ data }: MessageEvent<unknown>) => {
    if (data === 'signedIn' || data === 'signedOut') onEvent(data);
  };
  return () => {
    channel.close();
  };
}
