import Card from '@mui/material/Card';
import { Construction } from 'lucide-react';

import { EmptyState } from './EmptyState';

interface PlannedFeatureProps {
  feature: string;
  description: string;
  phase: number;
}

/**
 * Honest placeholder for a navigation destination whose feature isn't built yet: it says what is coming and when,
 * and offers no buttons that would do nothing. Removed page by page as features land.
 */
export function PlannedFeature({ feature, description, phase }: PlannedFeatureProps) {
  return (
    <Card>
      <EmptyState
        icon={Construction}
        title={`${feature} is on the way`}
        description={`${description} This page is built in phase ${String(phase)} of the frontend roadmap.`}
      />
    </Card>
  );
}
