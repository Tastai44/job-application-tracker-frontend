import Autocomplete from '@mui/material/Autocomplete';
import Box from '@mui/material/Box';
import TextField from '@mui/material/TextField';
import { Plus } from 'lucide-react';
import { type Ref, useEffect, useState } from 'react';

import type { CompanyRefDto } from '@/services/api/apiTypes';

import { useListCompaniesQuery } from '../api/companiesApi';

/** An option that creates a company from the typed text. */
interface CreateOption {
  create: true;
  name: string;
}
type Option = CompanyRefDto | CreateOption;

const isCreate = (option: Option): option is CreateOption => 'create' in option;
/** The API already filtered the options by the typed text; filtering them again here would drop the create option. */
const passThrough = (options: Option[]) => options;

interface CompanyAutocompleteProps {
  value: CompanyRefDto | null;
  onChange: (company: CompanyRefDto | null) => void;
  label: string;
  /** Offers "Add <typed name>" and calls this with the text; the caller creates the company and selects it. */
  onCreate?: (name: string) => void;
  required?: boolean;
  error?: boolean;
  helperText?: string;
  onBlur?: () => void;
  inputRef?: Ref<HTMLInputElement>;
  autoFocus?: boolean;
  size?: 'small' | 'medium';
}

/**
 * Picks a company by searching on the server (debounced), so it works however many companies there are.
 */
export function CompanyAutocomplete({
  value,
  onChange,
  label,
  onCreate,
  required,
  error,
  helperText,
  onBlur,
  inputRef,
  autoFocus,
  size,
}: CompanyAutocompleteProps) {
  const [inputValue, setInputValue] = useState('');
  const [search, setSearch] = useState('');
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(inputValue.trim());
    }, 250);
    return () => {
      clearTimeout(timer);
    };
  }, [inputValue]);

  // While the field shows the selected company's name, list every company rather than only that one.
  const query = search === value?.name ? '' : search;
  const { data, isFetching } = useListCompaniesQuery(
    { search: query || undefined, sort: 'Name', pageSize: 20 },
    { skip: !open },
  );

  const companies: Option[] = data?.items.map(({ id, name }) => ({ id, name })) ?? [];
  const typed = inputValue.trim();
  const exactMatch = companies.some((c) => !isCreate(c) && c.name.toLowerCase() === typed.toLowerCase());
  const options: Option[] =
    onCreate && typed && !exactMatch && typed !== value?.name
      ? [...companies, { create: true, name: typed }]
      : companies;

  return (
    <Autocomplete<Option>
      open={open}
      onOpen={() => {
        setOpen(true);
      }}
      onClose={() => {
        setOpen(false);
      }}
      value={value}
      onChange={(_event, option) => {
        if (option && isCreate(option)) onCreate?.(option.name);
        else onChange(option);
      }}
      inputValue={inputValue}
      onInputChange={(_event, next) => {
        setInputValue(next);
      }}
      options={options}
      filterOptions={passThrough}
      getOptionLabel={(option) => option.name}
      isOptionEqualToValue={(option, selected) =>
        !isCreate(option) && !isCreate(selected) && option.id === selected.id
      }
      getOptionKey={(option) => (isCreate(option) ? `create:${option.name}` : option.id)}
      loading={isFetching}
      noOptionsText={typed ? 'No matching companies' : 'No companies yet'}
      renderOption={({ key, ...props }, option) => (
        <Box component="li" key={key} {...props}>
          {isCreate(option) ? (
            <Box
              sx={{ display: 'flex', alignItems: 'center', gap: 1, color: 'primary.main', fontWeight: 500 }}
            >
              <Plus size={16} aria-hidden />
              Add &ldquo;{option.name}&rdquo; as a new company
            </Box>
          ) : (
            option.name
          )}
        </Box>
      )}
      onBlur={onBlur}
      size={size}
      renderInput={(params) => (
        <TextField
          {...params}
          label={label}
          required={required}
          error={error}
          helperText={helperText}
          inputRef={inputRef}
          autoFocus={autoFocus}
        />
      )}
    />
  );
}
