import Box from '@mui/material/Box';
import Chip from '@mui/material/Chip';

import type { ApplicationStatus, InterviewOutcome } from '@/services/api/apiTypes';
import { type Tone, toneColors } from '@/theme/tones';
import {
  applicationStatusLabels,
  applicationStatusTones,
  interviewOutcomeLabels,
  interviewOutcomeTones,
} from '@/utils/enumLabels';

interface ToneChipProps {
  label: string;
  tone: Tone;
  size?: 'small' | 'medium';
}

/** A tinted chip with a leading dot. The text label carries the meaning, colour reinforces it. */
export function ToneChip({ label, tone, size = 'small' }: ToneChipProps) {
  const { light, dark } = toneColors[tone];

  return (
    <Chip
      size={size}
      label={label}
      data-tone={tone}
      icon={<Box component="span" className="tone-dot" aria-hidden />}
      sx={(theme) => ({
        color: light.fg,
        bgcolor: light.bg,
        fontWeight: 500,
        '& .tone-dot': { width: 6, height: 6, borderRadius: '50%', bgcolor: light.dot, flexShrink: 0 },
        '& .MuiChip-icon': { ml: 1, mr: -0.25 },
        ...theme.applyStyles('dark', {
          color: dark.fg,
          bgcolor: dark.bg,
          '& .tone-dot': { bgcolor: dark.dot },
        }),
      })}
    />
  );
}

export function ApplicationStatusChip({
  status,
  size,
}: {
  status: ApplicationStatus;
  size?: 'small' | 'medium';
}) {
  return (
    <ToneChip label={applicationStatusLabels[status]} tone={applicationStatusTones[status]} size={size} />
  );
}

export function InterviewOutcomeChip({
  outcome,
  size,
}: {
  outcome: InterviewOutcome;
  size?: 'small' | 'medium';
}) {
  return (
    <ToneChip label={interviewOutcomeLabels[outcome]} tone={interviewOutcomeTones[outcome]} size={size} />
  );
}
