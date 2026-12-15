import { ExternalLink } from '@/components/data-display/DetailList';

import { locationLink } from '../schemas';

/** An interview's location: a link when it is a full http(s) URL (a meeting link), plain text otherwise. */
export function InterviewLocation({ location }: { location: string }) {
  const href = locationLink(location);
  return href ? <ExternalLink href={href}>{location.trim()}</ExternalLink> : <>{location}</>;
}
