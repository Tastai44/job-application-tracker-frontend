import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import CardActionArea from '@mui/material/CardActionArea';
import Collapse from '@mui/material/Collapse';
import FormControlLabel from '@mui/material/FormControlLabel';
import Link from '@mui/material/Link';
import MenuItem from '@mui/material/MenuItem';
import Switch from '@mui/material/Switch';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { DataGrid, type GridColDef } from '@mui/x-data-grid';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import { BriefcaseBusiness, Plus, SlidersHorizontal } from 'lucide-react';
import { useState } from 'react';
import { Link as RouterLink } from 'react-router';

import { PageHeader } from '@/components/common/PageHeader';
import { fromGridSortModel, toGridSortModel } from '@/components/data-display/gridSort';
import { ListPagination } from '@/components/data-display/ListPagination';
import { ApplicationStatusChip } from '@/components/data-display/StatusChip';
import { EmptyState } from '@/components/feedback/EmptyState';
import { ErrorState } from '@/components/feedback/ErrorState';
import { LoadingSkeleton } from '@/components/feedback/LoadingSkeleton';
import { filterRowSx } from '@/components/forms/filterRowSx';
import { MultiSelectFilter } from '@/components/forms/MultiSelectFilter';
import { SearchField } from '@/components/forms/SearchField';
import { useGetCompanyQuery } from '@/features/companies/api/companiesApi';
import { CompanyAutocomplete } from '@/features/companies/components/CompanyAutocomplete';
import { useIsDesktop } from '@/hooks/useIsDesktop';
import { useListParams } from '@/hooks/useListParams';
import { recordPaths } from '@/routes/paths';
import type { ApplicationSort, ApplicationStatus, JobApplicationSummaryDto } from '@/services/api/apiTypes';
import {
  applicationStatusLabels,
  employmentTypeLabels,
  enumValues,
  workModeLabels,
} from '@/utils/enumLabels';
import { formatDate, formatDateOfTimestamp, fromIsoDate, toIsoDate } from '@/utils/format';
import {
  arrayOfParam,
  boolParam,
  dateParam,
  idParam,
  intParam,
  oneOfParam,
  optionalOneOfParam,
  PAGE_SIZES,
  pageSizeParam,
  stringParam,
} from '@/utils/listParams';

import { useListApplicationsQuery } from '../api/applicationsApi';
import { EMPLOYMENT_TYPES, WORK_MODES } from '../schemas';

const STATUSES = enumValues(applicationStatusLabels);
const SORTS = [
  'Recent',
  'AppliedOn',
  'Company',
  'JobTitle',
  'CreatedAt',
] as const satisfies readonly ApplicationSort[];
const SPECIFIED_WORK_MODES = WORK_MODES.filter((m) => m !== 'Unspecified');
const SPECIFIED_EMPLOYMENT_TYPES = EMPLOYMENT_TYPES.filter((t) => t !== 'Unspecified');

const applicationListSpec = {
  page: intParam(1),
  pageSize: pageSizeParam(),
  sort: oneOfParam(SORTS, 'Recent'),
  // The API's default: newest first.
  descending: boolParam(true),
  search: stringParam('', 200),
  status: arrayOfParam(STATUSES),
  companyId: idParam(),
  workMode: optionalOneOfParam(SPECIFIED_WORK_MODES),
  employmentType: optionalOneOfParam(SPECIFIED_EMPLOYMENT_TYPES),
  appliedFrom: dateParam(),
  appliedTo: dateParam(),
  openOnly: boolParam(false),
};

const FIELD_TO_SORT: Partial<Record<string, ApplicationSort>> = {
  jobTitle: 'JobTitle',
  company: 'Company',
  appliedOn: 'AppliedOn',
  lastUpdated: 'Recent',
  createdAtUtc: 'CreatedAt',
};

const columns: GridColDef<JobApplicationSummaryDto>[] = [
  {
    field: 'jobTitle',
    headerName: 'Job title',
    flex: 1.5,
    minWidth: 200,
    renderCell: ({ row }) => (
      <Link component={RouterLink} to={recordPaths.application(row.id)} sx={{ fontWeight: 600 }}>
        {row.jobTitle}
      </Link>
    ),
  },
  {
    field: 'company',
    headerName: 'Company',
    flex: 1,
    minWidth: 150,
    valueGetter: (_value, row) => row.company.name,
    renderCell: ({ row }) => (
      <Link component={RouterLink} to={recordPaths.company(row.company.id)} color="inherit">
        {row.company.name}
      </Link>
    ),
  },
  {
    field: 'status',
    headerName: 'Status',
    width: 130,
    sortable: false,
    renderCell: ({ row }) => <ApplicationStatusChip status={row.status} />,
  },
  {
    field: 'location',
    headerName: 'Location',
    flex: 1,
    minWidth: 120,
    sortable: false,
    valueGetter: (_value, row) =>
      [row.location, row.workMode === 'Unspecified' ? null : workModeLabels[row.workMode]]
        .filter(Boolean)
        .join(' · '),
  },
  {
    field: 'appliedOn',
    headerName: 'Applied',
    width: 120,
    valueFormatter: (value: string | null) => (value ? formatDate(value) : '–'),
  },
  {
    field: 'lastUpdated',
    headerName: 'Last updated',
    width: 150,
    valueGetter: (_value, row) => row.updatedAtUtc ?? row.createdAtUtc,
    valueFormatter: (value: string) => formatDateOfTimestamp(value),
  },
  {
    field: 'createdAtUtc',
    headerName: 'Added',
    width: 120,
    valueFormatter: (value: string) => formatDateOfTimestamp(value),
  },
];

type Params = ReturnType<typeof useListParams<typeof applicationListSpec>>[0];

/** Filters beyond search, status and company, which sit behind "More filters". */
function countSecondaryFilters(p: Params): number {
  return [p.workMode, p.employmentType, p.appliedFrom ?? p.appliedTo, p.openOnly || undefined].filter(
    (v) => v !== undefined,
  ).length;
}

export function ApplicationsPage() {
  const [params, update, reset] = useListParams(applicationListSpec);
  const isDesktop = useIsDesktop();
  const secondary = countSecondaryFilters(params);
  const [moreOpen, setMoreOpen] = useState(secondary > 0);
  const { data, error, isLoading, isFetching, refetch } = useListApplicationsQuery({
    page: params.page,
    pageSize: params.pageSize,
    sort: params.sort,
    descending: params.descending,
    search: params.search || undefined,
    status: params.status.length ? params.status : undefined,
    companyId: params.companyId,
    workMode: params.workMode,
    employmentType: params.employmentType,
    appliedFrom: params.appliedFrom,
    appliedTo: params.appliedTo,
    openOnly: params.openOnly || undefined,
  });
  const filtered = params.search !== '' || params.status.length > 0 || !!params.companyId || secondary > 0;

  let content;
  if (isLoading) {
    content = <LoadingSkeleton variant={isDesktop ? 'table' : 'cards'} label="Loading applications…" />;
  } else if (error || !data) {
    content = <ErrorState error={error} onRetry={() => void refetch()} retrying={isFetching} />;
  } else if (data.totalCount === 0) {
    content = filtered ? (
      <EmptyState
        icon={BriefcaseBusiness}
        title="No applications match"
        description="Try other filters, or clear them to see everything."
        action={<Button onClick={reset}>Clear filters</Button>}
      />
    ) : (
      <EmptyState
        icon={BriefcaseBusiness}
        title="No applications yet"
        description="Add the roles you've applied for, or want to, and track them through to an offer."
        action={
          <Button
            variant="contained"
            component={RouterLink}
            to={recordPaths.newApplication()}
            startIcon={<Plus size={16} aria-hidden />}
          >
            Add application
          </Button>
        }
      />
    );
  } else if (isDesktop) {
    content = (
      <DataGrid
        aria-label="Applications"
        rows={data.items}
        columns={columns}
        rowCount={data.totalCount}
        loading={isFetching}
        autoHeight
        paginationMode="server"
        sortingMode="server"
        paginationModel={{ page: params.page - 1, pageSize: params.pageSize }}
        onPaginationModelChange={(model) => {
          if (model.pageSize !== params.pageSize) update({ pageSize: model.pageSize });
          else update({ page: model.page + 1 });
        }}
        pageSizeOptions={[...PAGE_SIZES]}
        sortModel={toGridSortModel(params.sort, params.descending, FIELD_TO_SORT)}
        onSortModelChange={(model) => {
          update(fromGridSortModel(model, FIELD_TO_SORT) ?? { sort: 'Recent', descending: true });
        }}
        sortingOrder={['desc', 'asc']}
        disableColumnMenu
        disableRowSelectionOnClick
        sx={{ bgcolor: 'background.paper' }}
      />
    );
  } else {
    content = (
      <>
        <Box
          component="ul"
          aria-label="Applications"
          sx={{ listStyle: 'none', p: 0, m: 0, display: 'grid', gap: 1 }}
        >
          {data.items.map((application) => (
            <li key={application.id}>
              <Card>
                <CardActionArea
                  component={RouterLink}
                  to={recordPaths.application(application.id)}
                  sx={{ p: 2 }}
                >
                  <Box
                    sx={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      gap: 1,
                      alignItems: 'flex-start',
                    }}
                  >
                    <Box sx={{ minWidth: 0 }}>
                      <Typography sx={{ fontWeight: 600 }}>{application.jobTitle}</Typography>
                      <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                        {application.company.name}
                      </Typography>
                    </Box>
                    <ApplicationStatusChip status={application.status} />
                  </Box>
                  <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                    {application.appliedOn
                      ? `Applied ${formatDate(application.appliedOn)}`
                      : 'Not applied yet'}
                  </Typography>
                </CardActionArea>
              </Card>
            </li>
          ))}
        </Box>
        <ListPagination
          page={params.page}
          pageSize={params.pageSize}
          totalCount={data.totalCount}
          itemLabel="applications"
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

  return (
    <>
      <PageHeader
        title="Applications"
        description="Every role you're tracking, from wishlist to offer."
        actions={
          <Button
            variant="contained"
            component={RouterLink}
            to={recordPaths.newApplication()}
            startIcon={<Plus size={16} aria-hidden />}
          >
            Add application
          </Button>
        }
      />
      <Box role="search" aria-label="Filter applications" sx={{ mb: 2 }}>
        <Box sx={filterRowSx}>
          <SearchField
            label="Search title or company"
            value={params.search}
            onChange={(search) => {
              update({ search }, { replace: true });
            }}
          />
          <StatusFilter
            value={params.status}
            onChange={(status) => {
              update({ status });
            }}
          />
          <CompanyFilter
            companyId={params.companyId}
            onChange={(companyId) => {
              update({ companyId });
            }}
          />
          <Button
            onClick={() => {
              setMoreOpen((open) => !open);
            }}
            aria-expanded={moreOpen}
            aria-controls="more-application-filters"
            startIcon={<SlidersHorizontal size={16} aria-hidden />}
            sx={{ height: 40 }}
          >
            {secondary > 0 ? `More filters (${secondary})` : 'More filters'}
          </Button>
          {filtered && (
            <Button onClick={reset} sx={{ height: 40 }}>
              Clear filters
            </Button>
          )}
        </Box>
        <Collapse in={moreOpen}>
          <Box id="more-application-filters" sx={[filterRowSx, { pt: 1.5 }]}>
            <TextField
              select
              label="Work mode"
              value={params.workMode ?? ''}
              onChange={(event) => {
                update({ workMode: SPECIFIED_WORK_MODES.find((m) => m === event.target.value) });
              }}
              fullWidth={false}
              sx={{ minWidth: 150 }}
            >
              <MenuItem value="">Any</MenuItem>
              {SPECIFIED_WORK_MODES.map((mode) => (
                <MenuItem key={mode} value={mode}>
                  {workModeLabels[mode]}
                </MenuItem>
              ))}
            </TextField>
            <TextField
              select
              label="Employment type"
              value={params.employmentType ?? ''}
              onChange={(event) => {
                update({ employmentType: SPECIFIED_EMPLOYMENT_TYPES.find((t) => t === event.target.value) });
              }}
              fullWidth={false}
              sx={{ minWidth: 170 }}
            >
              <MenuItem value="">Any</MenuItem>
              {SPECIFIED_EMPLOYMENT_TYPES.map((type) => (
                <MenuItem key={type} value={type}>
                  {employmentTypeLabels[type]}
                </MenuItem>
              ))}
            </TextField>
            <DateFilter
              label="Applied from"
              value={params.appliedFrom}
              maxDate={params.appliedTo}
              onChange={(appliedFrom) => {
                update({ appliedFrom });
              }}
            />
            <DateFilter
              label="Applied to"
              value={params.appliedTo}
              minDate={params.appliedFrom}
              onChange={(appliedTo) => {
                update({ appliedTo });
              }}
            />
            <FormControlLabel
              control={
                <Switch
                  checked={params.openOnly}
                  onChange={(event) => {
                    update({ openOnly: event.target.checked });
                  }}
                />
              }
              label="Open only"
            />
          </Box>
          {(params.appliedFrom ?? params.appliedTo) && (
            <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block', mt: 1 }}>
              A date range only includes applications you&apos;ve applied for, so wishlist items are hidden.
            </Typography>
          )}
        </Collapse>
      </Box>
      {content}
    </>
  );
}

function StatusFilter({
  value,
  onChange,
}: {
  value: ApplicationStatus[];
  onChange: (value: ApplicationStatus[]) => void;
}) {
  return (
    <MultiSelectFilter label="Status" labels={applicationStatusLabels} value={value} onChange={onChange} />
  );
}

/** Shows the selected company's name, which the URL (holding only its id) doesn't have. */
function CompanyFilter({
  companyId,
  onChange,
}: {
  companyId?: string;
  onChange: (id: string | undefined) => void;
}) {
  const { data: company } = useGetCompanyQuery(companyId ?? '', { skip: !companyId });
  const value = companyId && company?.id === companyId ? { id: company.id, name: company.name } : null;
  return (
    <Box sx={{ minWidth: { sm: 220 } }}>
      <CompanyAutocomplete
        label="Company"
        size="small"
        value={value}
        onChange={(selected) => {
          onChange(selected?.id);
        }}
      />
    </Box>
  );
}

function DateFilter({
  label,
  value,
  onChange,
  minDate,
  maxDate,
}: {
  label: string;
  value?: string;
  onChange: (value: string | undefined) => void;
  minDate?: string;
  maxDate?: string;
}) {
  return (
    <DatePicker
      label={label}
      value={fromIsoDate(value)}
      minDate={fromIsoDate(minDate) ?? undefined}
      maxDate={fromIsoDate(maxDate) ?? undefined}
      onChange={(date) => {
        if (date === null) onChange(undefined);
        else if (!Number.isNaN(date.getTime())) onChange(toIsoDate(date));
      }}
      slotProps={{ textField: { size: 'small', sx: { width: { sm: 180 } } }, field: { clearable: true } }}
    />
  );
}
