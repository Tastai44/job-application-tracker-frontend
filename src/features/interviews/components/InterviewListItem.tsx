import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Link from '@mui/material/Link';
import Typography from '@mui/material/Typography';
import { Link as RouterLink } from 'react-router';

import { InterviewOutcomeChip, ToneChip } from '@/components/data-display/StatusChip';
import { recordPaths } from '@/routes/paths';
import type { InterviewListItemDto } from '@/services/api/apiTypes';
import { interviewTypeLabels } from '@/utils/enumLabels';
import { formatTime } from '@/utils/format';

import { InterviewLocation } from './InterviewLocation';

/**
 * One interview in a schedule: time, type, the role (linking to its application, where it is managed), company,
 * location and outcome. A pending interview in the past is flagged as needing an outcome.
 */
export function InterviewListItem({ interview, now }: { interview: InterviewListItemDto; now: Date }) {
  const overdue = interview.outcome === 'Pending' && new Date(interview.scheduledAtUtc) < now;
  return (
    <Card component="li" variant="outlined" sx={{ p: 2, display: 'flex', gap: 2, alignItems: 'flex-start' }}>
      <Typography
        component="time"
        dateTime={interview.scheduledAtUtc}
        variant="body2"
        sx={{ fontWeight: 600, minWidth: 64, fontVariantNumeric: 'tabular-nums' }}
      >
        {formatTime(interview.scheduledAtUtc)}
      </Typography>
      <Box sx={{ minWidth: 0, flex: 1 }}>
        <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', columnGap: 1, rowGap: 0.5 }}>
          <Link
            component={RouterLink}
            to={recordPaths.application(interview.applicationId)}
            sx={{ fontWeight: 600 }}
          >
            {interview.jobTitle}
          </Link>
          <Typography variant="body2" component="span" sx={{ color: 'text.secondary' }}>
            {interview.company.name}
          </Typography>
        </Box>
        <Typography variant="body2" sx={{ color: 'text.secondary', overflowWrap: 'anywhere' }}>
          {interviewTypeLabels[interview.type]}
          {interview.location && (
            <>
              {' · '}
              <InterviewLocation location={interview.location} />
            </>
          )}
        </Typography>
      </Box>
      <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 0.5 }}>
        <InterviewOutcomeChip outcome={interview.outcome} />
        {overdue && <ToneChip label="Outcome needed" tone="amber" />}
      </Box>
    </Card>
  );
}
