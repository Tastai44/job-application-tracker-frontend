import type { GridSortModel } from '@mui/x-data-grid';

/**
 * Maps between the data grid's sort model and an API's `sort` + `descending` parameters. Only columns listed in
 * `fieldToSort` are sortable (the API sorts by a fixed set of keys).
 */
export function toGridSortModel<S extends string>(
  sort: S,
  descending: boolean,
  fieldToSort: Partial<Record<string, S>>,
): GridSortModel {
  const field = Object.keys(fieldToSort).find((key) => fieldToSort[key] === sort);
  return field ? [{ field, sort: descending ? 'desc' : 'asc' }] : [];
}

export function fromGridSortModel<S extends string>(
  model: GridSortModel,
  fieldToSort: Partial<Record<string, S>>,
): { sort: S; descending: boolean } | null {
  const [first] = model;
  const sort = first ? fieldToSort[first.field] : undefined;
  return first && sort ? { sort, descending: first.sort === 'desc' } : null;
}
