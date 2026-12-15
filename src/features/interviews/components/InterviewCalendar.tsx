import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import ButtonBase from '@mui/material/ButtonBase';
import Card from '@mui/material/Card';
import IconButton from '@mui/material/IconButton';
import Link from '@mui/material/Link';
import Typography from '@mui/material/Typography';
import { isSameDay, isSameMonth } from 'date-fns';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useState } from 'react';
import { Link as RouterLink } from 'react-router';

import { ErrorState } from '@/components/feedback/ErrorState';
import { useIsDesktop } from '@/hooks/useIsDesktop';
import { recordPaths } from '@/routes/paths';
import type { InterviewListItemDto, InterviewOutcome, InterviewType } from '@/services/api/apiTypes';
import { toneColors } from '@/theme/tones';
import { interviewOutcomeLabels, interviewOutcomeTones } from '@/utils/enumLabels';
import { formatDayHeading, formatMonth, formatTime, toIsoDate } from '@/utils/format';
import { visuallyHidden } from '@/utils/a11y';

import { useListInterviewsQuery } from '../api/interviewsApi';
import {
  gridRange,
  groupByLocalDay,
  monthGridDays,
  monthStart,
  shiftMonth,
  toMonthParam,
  WEEKDAYS,
} from '../calendar';
import { InterviewListItem } from './InterviewListItem';

/** The API's largest page. A month with more interviews than this is unlikely, but is said rather than hidden. */
const MAX_PER_MONTH = 100;
/** Entries shown inside a day cell on wide screens before "+N more". */
const PER_CELL = 3;

interface InterviewCalendarProps {
  /** `yyyy-MM`, or undefined for the current month. */
  month: string | undefined;
  onMonthChange: (month: string | undefined) => void;
  filters: { outcome?: InterviewOutcome[]; type?: InterviewType[] };
  now: Date;
}

/**
 * A month of interviews, Monday to Sunday, fetched with one range query. Selecting a day lists its interviews below
 * the grid; on phones the cells show only a count, so the list is how interviews are read there.
 */
export function InterviewCalendar({ month, onMonthChange, filters, now }: InterviewCalendarProps) {
  const isDesktop = useIsDesktop();
  const first = monthStart(month, now);
  const days = monthGridDays(first);
  const range = gridRange(days);
  const [selected, setSelected] = useState<Date | null>(null);
  const selectedDay =
    selected && isSameMonth(selected, first) ? selected : isSameMonth(now, first) ? now : null;

  const { data, error, isLoading, isFetching, refetch } = useListInterviewsQuery({
    ...filters,
    ...range,
    pageSize: MAX_PER_MONTH,
  });
  const byDay = groupByLocalDay(data?.items ?? []);
  const selectedInterviews = selectedDay ? (byDay.get(toIsoDate(selectedDay)) ?? []) : [];

  const go = (by: number) => {
    const next = shiftMonth(first, by);
    onMonthChange(isSameMonth(next, now) ? undefined : toMonthParam(next));
    setSelected(null);
  };

  return (
    <Box sx={{ display: 'grid', gap: 2 }}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
        <Typography variant="h5" component="h2" aria-live="polite" sx={{ minWidth: 180 }}>
          {formatMonth(first)}
        </Typography>
        <IconButton
          aria-label="Previous month"
          onClick={() => {
            go(-1);
          }}
        >
          <ChevronLeft size={18} aria-hidden />
        </IconButton>
        <IconButton
          aria-label="Next month"
          onClick={() => {
            go(1);
          }}
        >
          <ChevronRight size={18} aria-hidden />
        </IconButton>
        {!isSameMonth(first, now) && (
          <Button
            size="small"
            onClick={() => {
              onMonthChange(undefined);
              setSelected(null);
            }}
          >
            This month
          </Button>
        )}
      </Box>

      {error ? (
        <ErrorState error={error} onRetry={() => void refetch()} retrying={isFetching} />
      ) : (
        <>
          {data && data.totalCount > data.items.length && (
            <Alert severity="info">
              Showing the first {MAX_PER_MONTH} of {data.totalCount} interviews in this view. Use the filters,
              or the list view, to see the rest.
            </Alert>
          )}
          <Card
            role="group"
            aria-label={`Calendar, ${formatMonth(first)}`}
            aria-busy={isLoading || isFetching}
            sx={{ overflow: 'hidden' }}
          >
            <Box
              aria-hidden
              sx={{
                display: 'grid',
                gridTemplateColumns: 'repeat(7, minmax(0, 1fr))',
                borderBottom: 1,
                borderColor: 'divider',
              }}
            >
              {WEEKDAYS.map((day) => (
                <Typography
                  key={day}
                  variant="caption"
                  sx={{ py: 1, textAlign: 'center', color: 'text.secondary', fontWeight: 600 }}
                >
                  {isDesktop ? day : day.charAt(0)}
                </Typography>
              ))}
            </Box>
            <Box
              component="ol"
              sx={{
                listStyle: 'none',
                m: 0,
                p: 0,
                display: 'grid',
                gridTemplateColumns: 'repeat(7, minmax(0, 1fr))',
                opacity: isFetching ? 0.6 : 1,
                transition: 'opacity 120ms',
              }}
            >
              {days.map((day) => (
                <DayCell
                  key={day.toISOString()}
                  day={day}
                  interviews={byDay.get(toIsoDate(day)) ?? []}
                  inMonth={isSameMonth(day, first)}
                  isToday={isSameDay(day, now)}
                  selected={!!selectedDay && isSameDay(day, selectedDay)}
                  detailed={isDesktop}
                  onSelect={() => {
                    setSelected(day);
                  }}
                />
              ))}
            </Box>
          </Card>

          {selectedDay && (
            <Box component="section" aria-label={`Interviews on ${formatDayHeading(selectedDay)}`}>
              <Typography variant="subtitle2" component="h3" sx={{ mb: 1, color: 'text.secondary' }}>
                {formatDayHeading(selectedDay)}
              </Typography>
              {selectedInterviews.length === 0 ? (
                <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                  {isLoading ? 'Loading…' : 'No interviews on this day.'}
                </Typography>
              ) : (
                <Box component="ul" sx={{ listStyle: 'none', p: 0, m: 0, display: 'grid', gap: 1 }}>
                  {selectedInterviews.map((interview) => (
                    <InterviewListItem key={interview.id} interview={interview} now={now} />
                  ))}
                </Box>
              )}
            </Box>
          )}
        </>
      )}
    </Box>
  );
}

interface DayCellProps {
  day: Date;
  interviews: InterviewListItemDto[];
  inMonth: boolean;
  isToday: boolean;
  selected: boolean;
  /** Wide screens list the day's interviews in the cell; phones show a count. */
  detailed: boolean;
  onSelect: () => void;
}

function DayCell({ day, interviews, inMonth, isToday, selected, detailed, onSelect }: DayCellProps) {
  const count = interviews.length;
  const label = `${formatDayHeading(day)}, ${count === 0 ? 'no interviews' : `${count} interview${count === 1 ? '' : 's'}`}`;
  const hidden = count - PER_CELL;

  return (
    <Box
      component="li"
      sx={{
        minHeight: detailed ? 112 : 56,
        borderRight: 1,
        borderBottom: 1,
        borderColor: 'divider',
        '&:nth-of-type(7n)': { borderRight: 0 },
        // The selected day is tinted with the accent, so it never looks like a day outside the month (grey).
        bgcolor: selected
          ? 'rgba(var(--mui-palette-primary-mainChannel) / 0.1)'
          : inMonth
            ? 'transparent'
            : 'action.hover',
        p: 0.5,
        display: 'flex',
        flexDirection: 'column',
        gap: 0.25,
        minWidth: 0,
      }}
    >
      <ButtonBase
        onClick={onSelect}
        aria-label={label}
        aria-pressed={selected}
        sx={{
          alignSelf: detailed ? 'flex-start' : 'stretch',
          flexDirection: 'column',
          gap: 0.25,
          borderRadius: 1,
          p: 0.25,
          '&:focus-visible': { outline: 2, outlineColor: 'primary.main', outlineStyle: 'solid' },
        }}
      >
        <Box
          component="span"
          sx={{
            display: 'grid',
            placeItems: 'center',
            width: 26,
            height: 26,
            borderRadius: '50%',
            typography: 'caption',
            fontWeight: isToday ? 700 : 500,
            color: isToday ? 'primary.contrastText' : inMonth ? 'text.primary' : 'text.disabled',
            bgcolor: isToday ? 'primary.main' : 'transparent',
          }}
        >
          {day.getDate()}
        </Box>
        {!detailed && count > 0 && (
          <Box component="span" sx={{ typography: 'caption', color: 'primary.main', fontWeight: 600 }}>
            {count}
          </Box>
        )}
      </ButtonBase>
      {detailed &&
        interviews
          .slice(0, PER_CELL)
          .map((interview) => <CellEntry key={interview.id} interview={interview} />)}
      {detailed && hidden > 0 && (
        <Button size="small" onClick={onSelect} sx={{ alignSelf: 'flex-start', minWidth: 0, px: 0.5, py: 0 }}>
          +{hidden} more
          <Box component="span" sx={visuallyHidden}>
            {' '}
            on {formatDayHeading(day)}
          </Box>
        </Button>
      )}
    </Box>
  );
}

function CellEntry({ interview }: { interview: InterviewListItemDto }) {
  const tone = toneColors[interviewOutcomeTones[interview.outcome]];
  const struck = interview.outcome === 'Cancelled';
  return (
    <Link
      component={RouterLink}
      to={recordPaths.application(interview.applicationId)}
      underline="hover"
      title={`${formatTime(interview.scheduledAtUtc)} ${interview.company.name}: ${interview.jobTitle} (${interviewOutcomeLabels[interview.outcome]})`}
      sx={(theme) => ({
        display: 'block',
        typography: 'caption',
        lineHeight: 1.4,
        px: 0.5,
        borderRadius: 0.5,
        borderLeft: 3,
        borderColor: tone.light.dot,
        bgcolor: tone.light.bg,
        color: tone.light.fg,
        whiteSpace: 'nowrap',
        overflow: 'hidden',
        textOverflow: 'ellipsis',
        textDecoration: struck ? 'line-through' : undefined,
        ...theme.applyStyles('dark', {
          borderColor: tone.dark.dot,
          bgcolor: tone.dark.bg,
          color: tone.dark.fg,
        }),
      })}
    >
      {formatTime(interview.scheduledAtUtc)} {interview.company.name}
      <Box component="span" sx={visuallyHidden}>
        , {interview.jobTitle}, {interviewOutcomeLabels[interview.outcome]}
      </Box>
    </Link>
  );
}
