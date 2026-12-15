import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import Typography from '@mui/material/Typography';
import { CalendarDays, CalendarX2, List } from 'lucide-react';
import { useState } from 'react';
import { Link as RouterLink } from 'react-router';

import { PageHeader } from '@/components/common/PageHeader';
import { ListPagination } from '@/components/data-display/ListPagination';
import { EmptyState } from '@/components/feedback/EmptyState';
import { ErrorState } from '@/components/feedback/ErrorState';
import { LoadingSkeleton } from '@/components/feedback/LoadingSkeleton';
import { filterRowSx } from '@/components/forms/filterRowSx';
import { MultiSelectFilter } from '@/components/forms/MultiSelectFilter';
import { useListParams } from '@/hooks/useListParams';
import { paths } from '@/routes/paths';
import { enumValues, interviewOutcomeLabels, interviewTypeLabels } from '@/utils/enumLabels';
import { formatDayHeading, formatNumber, fromIsoDate } from '@/utils/format';
import { arrayOfParam, intParam, oneOfParam, pageSizeParam } from '@/utils/listParams';

import { useListInterviewsQuery } from '../api/interviewsApi';
import { groupByLocalDay, monthParam } from '../calendar';
import { InterviewCalendar } from '../components/InterviewCalendar';
import { InterviewListItem } from '../components/InterviewListItem';

const VIEWS = ['list', 'calendar'] as const;
const WHEN = ['upcoming', 'past'] as const;

const interviewListSpec = {
  view: oneOfParam(VIEWS, 'list'),
  when: oneOfParam(WHEN, 'upcoming'),
  month: monthParam(),
  outcome: arrayOfParam(enumValues(interviewOutcomeLabels)),
  type: arrayOfParam(enumValues(interviewTypeLabels)),
  page: intParam(1),
  pageSize: pageSizeParam(20),
};

/** The current time to the minute, fixed for the page's lifetime so query arguments (and the cache key) are stable. */
function useNow(): Date {
  const [now] = useState(() => {
    const date = new Date();
    date.setSeconds(0, 0);
    return date;
  });
  return now;
}

/**
 * The interview schedule across all applications (read-only: interviews are managed on their application). A list
 * of upcoming or past interviews, or a month calendar. View, month and filters live in the URL.
 */
export function InterviewsPage() {
  const [params, update, reset] = useListParams(interviewListSpec);
  const now = useNow();
  const filtered = params.outcome.length > 0 || params.type.length > 0;
  const filters = {
    outcome: params.outcome.length ? params.outcome : undefined,
    type: params.type.length ? params.type : undefined,
  };

  return (
    <>
      <PageHeader
        title="Interviews"
        description="Your interview schedule across all applications. Schedule and update interviews on each application."
      />
      <OverdueNotice
        now={now}
        onShow={() => {
          update({ view: 'list', when: 'past', outcome: ['Pending'], type: [] });
        }}
      />
      <Box role="search" aria-label="Filter interviews" sx={{ ...filterRowSx, mb: 2 }}>
        <ToggleButtonGroup
          exclusive
          size="small"
          value={params.view}
          onChange={(_event, view: (typeof VIEWS)[number] | null) => {
            if (view) update({ view });
          }}
          aria-label="View"
        >
          <ToggleButton value="list" sx={{ gap: 0.75, px: 1.5 }}>
            <List size={16} aria-hidden /> List
          </ToggleButton>
          <ToggleButton value="calendar" sx={{ gap: 0.75, px: 1.5 }}>
            <CalendarDays size={16} aria-hidden /> Calendar
          </ToggleButton>
        </ToggleButtonGroup>
        {params.view === 'list' && (
          <ToggleButtonGroup
            exclusive
            size="small"
            value={params.when}
            onChange={(_event, when: (typeof WHEN)[number] | null) => {
              if (when) update({ when });
            }}
            aria-label="Time"
          >
            <ToggleButton value="upcoming" sx={{ px: 1.5 }}>
              Upcoming
            </ToggleButton>
            <ToggleButton value="past" sx={{ px: 1.5 }}>
              Past
            </ToggleButton>
          </ToggleButtonGroup>
        )}
        <MultiSelectFilter
          label="Outcome"
          labels={interviewOutcomeLabels}
          value={params.outcome}
          onChange={(outcome) => {
            update({ outcome });
          }}
        />
        <MultiSelectFilter
          label="Type"
          labels={interviewTypeLabels}
          value={params.type}
          onChange={(type) => {
            update({ type });
          }}
        />
        {filtered && (
          <Button
            onClick={() => {
              update({ outcome: [], type: [] });
            }}
          >
            Clear filters
          </Button>
        )}
      </Box>

      {params.view === 'calendar' ? (
        <InterviewCalendar
          month={params.month}
          onMonthChange={(month) => {
            update({ month });
          }}
          filters={filters}
          now={now}
        />
      ) : (
        <InterviewList
          params={params}
          update={update}
          reset={reset}
          filters={filters}
          now={now}
          filtered={filtered}
        />
      )}
    </>
  );
}

type Params = ReturnType<typeof useListParams<typeof interviewListSpec>>[0];
type Update = ReturnType<typeof useListParams<typeof interviewListSpec>>[1];

interface InterviewListProps {
  params: Params;
  update: Update;
  reset: () => void;
  filters: { outcome?: Params['outcome']; type?: Params['type'] };
  now: Date;
  filtered: boolean;
}

function InterviewList({ params, update, reset, filters, now, filtered }: InterviewListProps) {
  const upcoming = params.when === 'upcoming';
  const { data, error, isLoading, isFetching, refetch } = useListInterviewsQuery({
    ...filters,
    ...(upcoming ? { from: now.toISOString() } : { to: now.toISOString(), descending: true }),
    page: params.page,
    pageSize: params.pageSize,
  });

  if (isLoading) return <LoadingSkeleton variant="cards" label="Loading interviews…" />;
  if (error || !data)
    return <ErrorState error={error} onRetry={() => void refetch()} retrying={isFetching} />;
  if (data.totalCount === 0) {
    return (
      <Card>
        {filtered ? (
          <EmptyState
            icon={CalendarX2}
            title="No interviews match"
            description="Try other filters, or clear them."
            action={<Button onClick={reset}>Clear filters</Button>}
          />
        ) : (
          <EmptyState
            icon={CalendarX2}
            title={upcoming ? 'No upcoming interviews' : 'No past interviews'}
            description="Interviews are scheduled from an application's page, and appear here with their date and outcome."
            action={
              <Button component={RouterLink} to={paths.applications}>
                Go to applications
              </Button>
            }
          />
        )}
      </Card>
    );
  }

  const days = [...groupByLocalDay(data.items).entries()];
  // The API orders past interviews newest first; keep that order between days.
  if (!upcoming) days.reverse();

  return (
    <>
      <Box sx={{ display: 'grid', gap: 3, opacity: isFetching ? 0.7 : 1 }} aria-busy={isFetching}>
        {days.map(([day, interviews]) => {
          const date = fromIsoDate(day);
          return (
            <Box component="section" key={day} aria-label={date ? formatDayHeading(date) : day}>
              <Typography variant="subtitle2" component="h2" sx={{ mb: 1, color: 'text.secondary' }}>
                {date ? formatDayHeading(date) : day}
              </Typography>
              <Box component="ul" sx={{ listStyle: 'none', p: 0, m: 0, display: 'grid', gap: 1 }}>
                {(upcoming ? interviews : [...interviews].reverse()).map((interview) => (
                  <InterviewListItem key={interview.id} interview={interview} now={now} />
                ))}
              </Box>
            </Box>
          );
        })}
      </Box>
      <ListPagination
        page={params.page}
        pageSize={params.pageSize}
        totalCount={data.totalCount}
        itemLabel="interviews"
        onPageChange={(page) => {
          update({ page });
          window.scrollTo({ top: 0 });
        }}
        onPageSizeChange={(pageSize) => {
          update({ pageSize });
        }}
      />
    </>
  );
}

/** Pending interviews whose time has passed: the person still has to record how they went. */
function OverdueNotice({ now, onShow }: { now: Date; onShow: () => void }) {
  const { data } = useListInterviewsQuery({ to: now.toISOString(), outcome: ['Pending'], pageSize: 1 });
  const count = data?.totalCount ?? 0;
  if (count === 0) return null;
  return (
    <Alert
      severity="warning"
      sx={{ mb: 2 }}
      action={
        <Button color="inherit" size="small" onClick={onShow}>
          Show them
        </Button>
      }
    >
      {count === 1
        ? '1 past interview still needs an outcome.'
        : `${formatNumber(count)} past interviews still need an outcome.`}
    </Alert>
  );
}
