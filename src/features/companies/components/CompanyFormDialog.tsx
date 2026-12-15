import { zodResolver } from '@hookform/resolvers/zod';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import { useTheme } from '@mui/material/styles';
import TextField from '@mui/material/TextField';
import useMediaQuery from '@mui/material/useMediaQuery';
import { useSnackbar } from 'notistack';
import { useId, useState } from 'react';
import { type Control, Controller, useForm } from 'react-hook-form';

import type { CompanyDto } from '@/services/api/apiTypes';
import { applyServerErrors, formErrorMessage } from '@/utils/serverFormErrors';

import { useCreateCompanyMutation, useUpdateCompanyMutation } from '../api/companiesApi';
import {
  COMPANY_LIMITS,
  type CompanyFormValues,
  companyFormValues,
  companySchema,
  toCompanyRequest,
} from '../schemas';

interface CompanyFormDialogProps {
  open: boolean;
  /** Edit this company; omit to create one. */
  company?: CompanyDto | null;
  /** Prefills the name when creating (e.g. from a company picker's search text). */
  initialName?: string;
  onClose: () => void;
  onSaved?: (company: CompanyDto) => void;
}

const FIELDS = ['name', 'website', 'industry', 'location', 'notes'] as const;

/** Create or edit a company. Server rules are mirrored client-side; a duplicate name (409) lands on the name field. */
export function CompanyFormDialog(props: CompanyFormDialogProps) {
  const theme = useTheme();
  const fullScreen = useMediaQuery(theme.breakpoints.down('sm'), { noSsr: true });
  const titleId = useId();
  const [saving, setSaving] = useState(false);

  // The form lives in a child that the dialog mounts on open and unmounts on close, so every opening starts from
  // the record (or a blank form) without resetting state in an effect.
  return (
    <Dialog
      open={props.open}
      onClose={saving ? undefined : props.onClose}
      fullScreen={fullScreen}
      fullWidth
      maxWidth="sm"
      aria-labelledby={titleId}
    >
      <CompanyForm {...props} titleId={titleId} onSavingChange={setSaving} />
    </Dialog>
  );
}

function CompanyForm({
  company,
  initialName,
  onClose,
  onSaved,
  titleId,
  onSavingChange,
}: CompanyFormDialogProps & { titleId: string; onSavingChange: (saving: boolean) => void }) {
  const { enqueueSnackbar } = useSnackbar();
  const [createCompany, createState] = useCreateCompanyMutation();
  const [updateCompany, updateState] = useUpdateCompanyMutation();
  const saving = createState.isLoading || updateState.isLoading;
  const [formError, setFormError] = useState<string | null>(null);
  const isEdit = !!company;

  const { control, handleSubmit, setError } = useForm<CompanyFormValues>({
    resolver: zodResolver(companySchema),
    defaultValues: { ...companyFormValues(company), ...(company ? {} : { name: initialName ?? '' }) },
    mode: 'onTouched',
  });

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    onSavingChange(true);
    const body = toCompanyRequest(values);
    try {
      const saved = company
        ? await updateCompany({ id: company.id, body }).unwrap()
        : await createCompany(body).unwrap();
      enqueueSnackbar(isEdit ? 'Company updated.' : `${saved.name} added.`, { variant: 'success' });
      onSavingChange(false);
      onSaved?.(saved);
      onClose();
    } catch (error) {
      onSavingChange(false);
      const left = applyServerErrors(error, setError, FIELDS);
      if (left?.kind === 'conflict') {
        setError('name', { type: 'server', message: left.message }, { shouldFocus: true });
      } else if (left) {
        setFormError(formErrorMessage(left));
      }
    }
  });

  return (
    <Box component="form" noValidate onSubmit={(event) => void onSubmit(event)}>
      <DialogTitle id={titleId}>{isEdit ? 'Edit company' : 'Add company'}</DialogTitle>
      <DialogContent sx={{ display: 'grid', gap: 2, pt: '8px !important' }}>
        {formError && <Alert severity="error">{formError}</Alert>}
        <Text control={control} name="name" label="Name" required autoFocus />
        <Text
          control={control}
          name="website"
          label="Website"
          placeholder="acme.com"
          type="url"
          autoComplete="url"
        />
        <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { sm: '1fr 1fr' } }}>
          <Text control={control} name="industry" label="Industry" placeholder="e.g. Fintech" />
          <Text control={control} name="location" label="Location" placeholder="e.g. Sydney" />
        </Box>
        <Text control={control} name="notes" label="Notes" multiline minRows={3} maxRows={10} />
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2.5 }}>
        <Button onClick={onClose} disabled={saving}>
          Cancel
        </Button>
        <Button type="submit" variant="contained" loading={saving}>
          {isEdit ? 'Save changes' : 'Add company'}
        </Button>
      </DialogActions>
    </Box>
  );
}

interface TextProps {
  control: Control<CompanyFormValues>;
  name: keyof CompanyFormValues;
  label: string;
  required?: boolean;
  autoFocus?: boolean;
  placeholder?: string;
  type?: string;
  autoComplete?: string;
  multiline?: boolean;
  minRows?: number;
  maxRows?: number;
}

function Text({ control, name, ...props }: TextProps) {
  return (
    <Controller
      name={name}
      control={control}
      render={({ field: { ref, ...field }, fieldState }) => (
        <TextField
          {...field}
          {...props}
          inputRef={ref}
          error={!!fieldState.error}
          helperText={fieldState.error?.message}
          slotProps={{ htmlInput: { maxLength: COMPANY_LIMITS[name] } }}
        />
      )}
    />
  );
}
