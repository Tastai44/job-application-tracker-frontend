import Checkbox from '@mui/material/Checkbox';
import ListItemText from '@mui/material/ListItemText';
import MenuItem from '@mui/material/MenuItem';
import TextField from '@mui/material/TextField';

interface MultiSelectFilterProps<T extends string> {
  label: string;
  /** Every choice, in display order, with its label. */
  labels: Record<T, string>;
  value: T[];
  onChange: (value: T[]) => void;
  /** Shown when nothing is selected. */
  emptyLabel?: string;
}

/** A list filter that takes several values (sent to the API as repeated parameters), with "Any" when empty. */
export function MultiSelectFilter<T extends string>({
  label,
  labels,
  value,
  onChange,
  emptyLabel = 'Any',
}: MultiSelectFilterProps<T>) {
  const options = Object.keys(labels) as T[];
  return (
    <TextField
      select
      label={label}
      value={value}
      onChange={(event) => {
        const raw = event.target.value as unknown;
        const selected = Array.isArray(raw) ? raw : String(raw).split(',');
        onChange(options.filter((o) => selected.includes(o)));
      }}
      fullWidth={false}
      sx={{ minWidth: 180, maxWidth: { sm: 280 } }}
      slotProps={{
        select: {
          multiple: true,
          renderValue: (selected) =>
            (selected as T[]).length === 0 ? emptyLabel : (selected as T[]).map((s) => labels[s]).join(', '),
          displayEmpty: true,
        },
        inputLabel: { shrink: true },
      }}
    >
      {options.map((option) => (
        <MenuItem key={option} value={option}>
          <Checkbox checked={value.includes(option)} size="small" sx={{ p: 0, mr: 1 }} />
          <ListItemText primary={labels[option]} />
        </MenuItem>
      ))}
    </TextField>
  );
}
