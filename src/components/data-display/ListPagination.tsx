import Box from '@mui/material/Box';
import MenuItem from '@mui/material/MenuItem';
import Pagination from '@mui/material/Pagination';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';

import { formatNumber } from '@/utils/format';
import { PAGE_SIZES } from '@/utils/listParams';

interface ListPaginationProps {
  page: number;
  pageSize: number;
  totalCount: number;
  onPageChange: (page: number) => void;
  onPageSizeChange: (pageSize: number) => void;
  /** e.g. "applications". */
  itemLabel: string;
}

/** Paging for card lists on small screens (the data grid has its own footer on larger ones). */
export function ListPagination({
  page,
  pageSize,
  totalCount,
  onPageChange,
  onPageSizeChange,
  itemLabel,
}: ListPaginationProps) {
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
  const first = totalCount === 0 ? 0 : (page - 1) * pageSize + 1;
  const last = Math.min(page * pageSize, totalCount);

  return (
    <Box
      component="nav"
      aria-label={`${itemLabel} pages`}
      sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 1.5, mt: 2 }}
    >
      <Typography variant="body2" sx={{ color: 'text.secondary' }} aria-live="polite">
        {formatNumber(first)}–{formatNumber(last)} of {formatNumber(totalCount)} {itemLabel}
      </Typography>
      {totalPages > 1 && (
        <Pagination
          page={Math.min(page, totalPages)}
          count={totalPages}
          onChange={(_event, next) => {
            onPageChange(next);
          }}
          siblingCount={0}
          color="primary"
        />
      )}
      <TextField
        select
        label="Per page"
        value={pageSize}
        onChange={(event) => {
          onPageSizeChange(Number(event.target.value));
        }}
        sx={{ width: 120 }}
      >
        {PAGE_SIZES.map((size) => (
          <MenuItem key={size} value={size}>
            {size}
          </MenuItem>
        ))}
      </TextField>
    </Box>
  );
}
