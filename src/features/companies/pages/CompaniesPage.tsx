import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import CardActionArea from '@mui/material/CardActionArea';
import Link from '@mui/material/Link';
import Typography from '@mui/material/Typography';
import { DataGrid, type GridColDef } from '@mui/x-data-grid';
import { Building2, Plus } from 'lucide-react';
import { useState } from 'react';
import { Link as RouterLink } from 'react-router';

import { PageHeader } from '@/components/common/PageHeader';
import { fromGridSortModel, toGridSortModel } from '@/components/data-display/gridSort';
import { ListPagination } from '@/components/data-display/ListPagination';
import { EmptyState } from '@/components/feedback/EmptyState';
import { ErrorState } from '@/components/feedback/ErrorState';
import { LoadingSkeleton } from '@/components/feedback/LoadingSkeleton';
import { filterRowSx } from '@/components/forms/filterRowSx';
import { SearchField } from '@/components/forms/SearchField';
import { useIsDesktop } from '@/hooks/useIsDesktop';
import { useListParams } from '@/hooks/useListParams';
import { recordPaths } from '@/routes/paths';
import type { CompanyDto, CompanySort } from '@/services/api/apiTypes';
import { formatDateOfTimestamp, formatNumber } from '@/utils/format';
import { boolParam, intParam, oneOfParam, PAGE_SIZES, pageSizeParam, stringParam } from '@/utils/listParams';

import { useListCompaniesQuery } from '../api/companiesApi';
import { CompanyFormDialog } from '../components/CompanyFormDialog';

const SORTS = ['Name', 'ApplicationCount', 'Recent'] as const satisfies readonly CompanySort[];

const listSpec = {
  page: intParam(1),
  pageSize: pageSizeParam(),
  sort: oneOfParam(SORTS, 'Name'),
  descending: boolParam(false),
  search: stringParam('', 200),
  industry: stringParam('', 100),
};

/** Grid column → API sort key. Other columns aren't sortable: the API can't sort by them. */
const FIELD_TO_SORT: Partial<Record<string, CompanySort>> = {
  name: 'Name',
  applicationCount: 'ApplicationCount',
  lastUpdated: 'Recent',
};

const columns: GridColDef<CompanyDto>[] = [
  {
    field: 'name',
    headerName: 'Name',
    flex: 1.4,
    minWidth: 180,
    renderCell: ({ row }) => (
      <Link component={RouterLink} to={recordPaths.company(row.id)} sx={{ fontWeight: 600 }}>
        {row.name}
      </Link>
    ),
  },
  { field: 'industry', headerName: 'Industry', flex: 1, minWidth: 130, sortable: false },
  { field: 'location', headerName: 'Location', flex: 1, minWidth: 130, sortable: false },
  {
    field: 'applicationCount',
    headerName: 'Applications',
    type: 'number',
    width: 130,
    valueFormatter: (value: number) => formatNumber(value),
  },
  {
    field: 'lastUpdated',
    headerName: 'Last updated',
    width: 140,
    valueGetter: (_value, row) => row.updatedAtUtc ?? row.createdAtUtc,
    valueFormatter: (value: string) => formatDateOfTimestamp(value),
  },
];

export function CompaniesPage() {
  const [params, update, reset] = useListParams(listSpec);
  const isDesktop = useIsDesktop();
  const [creating, setCreating] = useState(false);
  const { data, error, isLoading, isFetching, refetch } = useListCompaniesQuery({
    page: params.page,
    pageSize: params.pageSize,
    sort: params.sort,
    descending: params.descending,
    search: params.search || undefined,
    industry: params.industry || undefined,
  });
  const filtered = params.search !== '' || params.industry !== '';

  let content;
  if (isLoading) {
    content = <LoadingSkeleton variant={isDesktop ? 'table' : 'cards'} label="Loading companies…" />;
  } else if (error || !data) {
    content = <ErrorState error={error} onRetry={() => void refetch()} retrying={isFetching} />;
  } else if (data.totalCount === 0) {
    content = filtered ? (
      <EmptyState
        icon={Building2}
        title="No companies match"
        description="Try a different name or industry."
        action={<Button onClick={reset}>Clear filters</Button>}
      />
    ) : (
      <EmptyState
        icon={Building2}
        title="No companies yet"
        description="Add the companies you're applying to. Each application belongs to one."
        action={
          <Button
            variant="contained"
            startIcon={<Plus size={16} aria-hidden />}
            onClick={() => {
              setCreating(true);
            }}
          >
            Add company
          </Button>
        }
      />
    );
  } else if (isDesktop) {
    content = (
      <DataGrid
        aria-label="Companies"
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
          const next = fromGridSortModel(model, FIELD_TO_SORT);
          update(next ?? { sort: listSpec.sort.defaultValue, descending: false });
        }}
        sortingOrder={['asc', 'desc']}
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
          aria-label="Companies"
          sx={{ listStyle: 'none', p: 0, m: 0, display: 'grid', gap: 1 }}
        >
          {data.items.map((company) => (
            <li key={company.id}>
              <Card>
                <CardActionArea component={RouterLink} to={recordPaths.company(company.id)} sx={{ p: 2 }}>
                  <Typography sx={{ fontWeight: 600 }}>{company.name}</Typography>
                  <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                    {[company.industry, company.location].filter(Boolean).join(' · ') || 'No details yet'}
                  </Typography>
                  <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                    {company.applicationCount === 1
                      ? '1 application'
                      : `${formatNumber(company.applicationCount)} applications`}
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
          itemLabel="companies"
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
        title="Companies"
        description="Organisations you've applied to or are watching."
        actions={
          <Button
            variant="contained"
            startIcon={<Plus size={16} aria-hidden />}
            onClick={() => {
              setCreating(true);
            }}
          >
            Add company
          </Button>
        }
      />
      <Box role="search" aria-label="Filter companies" sx={[filterRowSx, { mb: 2 }]}>
        <SearchField
          label="Search by name"
          value={params.search}
          onChange={(search) => {
            update({ search }, { replace: true });
          }}
        />
        <SearchField
          label="Industry"
          value={params.industry}
          maxLength={100}
          onChange={(industry) => {
            update({ industry }, { replace: true });
          }}
        />
      </Box>
      {content}
      <CompanyFormDialog
        open={creating}
        onClose={() => {
          setCreating(false);
        }}
      />
    </>
  );
}
