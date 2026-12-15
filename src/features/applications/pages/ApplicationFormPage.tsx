import { zodResolver } from '@hookform/resolvers/zod';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import InputAdornment from '@mui/material/InputAdornment';
import MenuItem from '@mui/material/MenuItem';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import { useSnackbar } from 'notistack';
import { type ReactNode, useState } from 'react';
import { type Control, Controller, useForm } from 'react-hook-form';
import { Link as RouterLink, useNavigate, useParams, useSearchParams } from 'react-router';

import { BackLink } from '@/components/common/BackLink';
import { PageHeader } from '@/components/common/PageHeader';
import { ErrorState } from '@/components/feedback/ErrorState';
import { LoadingSkeleton } from '@/components/feedback/LoadingSkeleton';
import { useGetCompanyQuery } from '@/features/companies/api/companiesApi';
import { CompanyAutocomplete } from '@/features/companies/components/CompanyAutocomplete';
import { CompanyFormDialog } from '@/features/companies/components/CompanyFormDialog';
import { useUnsavedChangesGuard } from '@/hooks/useUnsavedChangesGuard';
import { paths, recordPaths } from '@/routes/paths';
import type { CompanyRefDto, JobApplicationDto } from '@/services/api/apiTypes';
import { toApiError } from '@/services/api/errors';
import { employmentTypeLabels, workModeLabels } from '@/utils/enumLabels';
import { applyServerErrors, formErrorMessage } from '@/utils/serverFormErrors';
import { idParam } from '@/utils/listParams';

import {
  useCreateApplicationMutation,
  useGetApplicationQuery,
  useUpdateApplicationMutation,
} from '../api/applicationsApi';
import {
  APPLICATION_ERROR_ALIASES,
  APPLICATION_LIMITS,
  type ApplicationFormValues,
  applicationFormValues,
  applicationSchema,
  EMPLOYMENT_TYPES,
  latestAppliedOn,
  toCreateRequest,
  toUpdateRequest,
  WORK_MODES,
} from '../schemas';

const FIELDS = [
  'company',
  'jobTitle',
  'jobUrl',
  'location',
  'workMode',
  'employmentType',
  'notes',
  'appliedOn',
] as const;
const companyIdParam = idParam();

/** `/applications/new` (optionally `?companyId=` to preselect the company). */
export function NewApplicationPage() {
  const [searchParams] = useSearchParams();
  const companyId = companyIdParam.parse(searchParams.getAll('companyId'));
  const { data: company, isLoading } = useGetCompanyQuery(companyId ?? '', { skip: !companyId });

  return (
    <>
      <BackLink to={paths.applications}>Applications</BackLink>
      <PageHeader title="New application" description="Track a role you've applied for, or want to." />
      {isLoading ? (
        <LoadingSkeleton variant="detail" label="Loading company…" />
      ) : (
        <ApplicationForm company={company ? { id: company.id, name: company.name } : null} />
      )}
    </>
  );
}

/** `/applications/:applicationId/edit`. Closed applications can't be edited (the API answers 409). */
export function EditApplicationPage() {
  const { applicationId = '' } = useParams();
  const { data: application, error, isLoading, isFetching, refetch } = useGetApplicationQuery(applicationId);
  const back = application ? recordPaths.application(application.id) : paths.applications;

  let content: ReactNode;
  if (isLoading) content = <LoadingSkeleton variant="detail" label="Loading application…" />;
  else if (error || !application) {
    const notFound = toApiError(error).kind === 'notFound';
    content = (
      <ErrorState
        error={error}
        title={notFound ? 'Application not found' : undefined}
        onRetry={notFound ? undefined : () => void refetch()}
        retrying={isFetching}
      />
    );
  } else if (application.isClosed) {
    content = (
      <Alert
        severity="info"
        action={
          <Button component={RouterLink} to={back}>
            Back to application
          </Button>
        }
      >
        This application is closed ({application.status.toLowerCase()}), so its details can no longer be
        changed. You can still edit its description and notes on the application page.
      </Alert>
    );
  } else content = <ApplicationForm application={application} />;

  return (
    <>
      <BackLink to={back}>{application ? application.jobTitle : 'Applications'}</BackLink>
      <PageHeader title="Edit application" description={application?.company.name} />
      {content}
    </>
  );
}

interface ApplicationFormProps {
  application?: JobApplicationDto;
  company?: CompanyRefDto | null;
}

function ApplicationForm({ application, company }: ApplicationFormProps) {
  const navigate = useNavigate();
  const { enqueueSnackbar } = useSnackbar();
  const [createApplication, createState] = useCreateApplicationMutation();
  const [updateApplication, updateState] = useUpdateApplicationMutation();
  const saving = createState.isLoading || updateState.isLoading;
  const [formError, setFormError] = useState<string | null>(null);
  const [newCompanyName, setNewCompanyName] = useState<string | null>(null);
  const isEdit = !!application;

  const { control, handleSubmit, setError, setValue, formState } = useForm<ApplicationFormValues>({
    resolver: zodResolver(applicationSchema),
    defaultValues: applicationFormValues(application, company),
    mode: 'onTouched',
  });
  const guard = useUnsavedChangesGuard(formState.isDirty);

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    try {
      const result = application
        ? await updateApplication({
            id: application.id,
            body: toUpdateRequest(values),
            previousCompanyId: application.company.id,
          }).unwrap()
        : await createApplication(toCreateRequest(values)).unwrap();
      enqueueSnackbar(isEdit ? 'Changes saved.' : 'Application added.', { variant: 'success' });
      guard.allowNavigation();
      void navigate(recordPaths.application(result.id), { replace: isEdit });
    } catch (error) {
      const left = applyServerErrors(error, setError, FIELDS, APPLICATION_ERROR_ALIASES);
      if (left) setFormError(formErrorMessage(left));
    }
  });

  return (
    <Box component="form" noValidate onSubmit={(event) => void onSubmit(event)} sx={{ maxWidth: 820 }}>
      {formError && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {formError}
        </Alert>
      )}

      <Section title="Role">
        <Controller
          name="company"
          control={control}
          render={({ field, fieldState }) => (
            <CompanyAutocomplete
              label="Company"
              required
              value={field.value}
              onChange={field.onChange}
              onBlur={field.onBlur}
              inputRef={field.ref}
              onCreate={setNewCompanyName}
              autoFocus={!company && !application}
              error={!!fieldState.error}
              helperText={fieldState.error?.message ?? 'Search your companies, or type a new name to add it.'}
            />
          )}
        />
        <Text
          control={control}
          name="jobTitle"
          label="Job title"
          required
          maxLength={APPLICATION_LIMITS.jobTitle}
          autoFocus={!!company}
        />
        <Text
          control={control}
          name="jobUrl"
          label="Job ad link"
          placeholder="https://careers.acme.com/jobs/123"
          type="url"
          maxLength={APPLICATION_LIMITS.jobUrl}
        />
        <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { sm: '1fr 1fr 1fr' } }}>
          <Text
            control={control}
            name="location"
            label="Location"
            placeholder="e.g. Melbourne"
            maxLength={APPLICATION_LIMITS.location}
          />
          <Controller
            name="workMode"
            control={control}
            render={({ field: { ref, ...field } }) => (
              <TextField {...field} inputRef={ref} select label="Work mode">
                {WORK_MODES.map((mode) => (
                  <MenuItem key={mode} value={mode}>
                    {mode === 'Unspecified' ? 'Not specified' : workModeLabels[mode]}
                  </MenuItem>
                ))}
              </TextField>
            )}
          />
          <Controller
            name="employmentType"
            control={control}
            render={({ field: { ref, ...field } }) => (
              <TextField {...field} inputRef={ref} select label="Employment type">
                {EMPLOYMENT_TYPES.map((type) => (
                  <MenuItem key={type} value={type}>
                    {type === 'Unspecified' ? 'Not specified' : employmentTypeLabels[type]}
                  </MenuItem>
                ))}
              </TextField>
            )}
          />
        </Box>
      </Section>

      <Section title="Salary" description="Optional. Enter a minimum, a maximum, or both.">
        <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { sm: '2fr 2fr 1fr' } }}>
          <Text control={control} name="salaryMin" label="Minimum" inputMode="decimal" />
          <Text control={control} name="salaryMax" label="Maximum" inputMode="decimal" />
          <Text control={control} name="currency" label="Currency" maxLength={3} uppercase />
        </Box>
      </Section>

      {!isEdit && (
        <Section title="Status">
          <Controller
            name="appliedOn"
            control={control}
            render={({ field, fieldState }) => (
              <DatePicker
                label="Applied on"
                value={field.value}
                onChange={field.onChange}
                maxDate={latestAppliedOn()}
                inputRef={field.ref}
                slotProps={{
                  textField: {
                    onBlur: field.onBlur,
                    error: !!fieldState.error,
                    helperText:
                      fieldState.error?.message ??
                      'Leave empty to add it to your wishlist; set it if you have already applied.',
                  },
                  field: { clearable: true },
                }}
              />
            )}
          />
        </Section>
      )}

      <Section title="Description" description="The job description, contacts, anything worth remembering.">
        <Text
          control={control}
          name="notes"
          label="Description"
          multiline
          maxLength={APPLICATION_LIMITS.notes}
        />
      </Section>

      <Box sx={{ display: 'flex', gap: 1, justifyContent: 'flex-end', mt: 1 }}>
        <Button
          component={RouterLink}
          to={application ? recordPaths.application(application.id) : paths.applications}
        >
          Cancel
        </Button>
        <Button type="submit" variant="contained" loading={saving}>
          {isEdit ? 'Save changes' : 'Add application'}
        </Button>
      </Box>

      <CompanyFormDialog
        open={newCompanyName !== null}
        initialName={newCompanyName ?? ''}
        onClose={() => {
          setNewCompanyName(null);
        }}
        onSaved={(created) => {
          setValue(
            'company',
            { id: created.id, name: created.name },
            { shouldDirty: true, shouldValidate: true },
          );
        }}
      />
      {guard.dialog}
    </Box>
  );
}

function Section({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: ReactNode;
}) {
  return (
    <Card component="section" aria-label={title} sx={{ mb: 2 }}>
      <CardContent sx={{ display: 'grid', gap: 2 }}>
        <Box>
          <Typography variant="h6" component="h2">
            {title}
          </Typography>
          {description && (
            <Typography variant="body2" sx={{ color: 'text.secondary' }}>
              {description}
            </Typography>
          )}
        </Box>
        {children}
      </CardContent>
    </Card>
  );
}

interface TextProps {
  control: Control<ApplicationFormValues>;
  name: 'jobTitle' | 'jobUrl' | 'location' | 'salaryMin' | 'salaryMax' | 'currency' | 'notes';
  label: string;
  required?: boolean;
  autoFocus?: boolean;
  placeholder?: string;
  type?: string;
  maxLength?: number;
  multiline?: boolean;
  inputMode?: 'decimal';
  startAdornment?: string;
  uppercase?: boolean;
}

function Text({
  control,
  name,
  maxLength,
  inputMode,
  startAdornment,
  uppercase,
  multiline,
  ...props
}: TextProps) {
  return (
    <Controller
      name={name}
      control={control}
      render={({ field: { ref, onChange, ...field }, fieldState }) => (
        <TextField
          {...field}
          {...props}
          onChange={(event) => {
            onChange(uppercase ? event.target.value.toUpperCase() : event.target.value);
          }}
          inputRef={ref}
          multiline={multiline}
          minRows={multiline ? 4 : undefined}
          maxRows={multiline ? 16 : undefined}
          error={!!fieldState.error}
          helperText={fieldState.error?.message}
          slotProps={{
            htmlInput: { maxLength, inputMode },
            input: startAdornment
              ? { startAdornment: <InputAdornment position="start">{startAdornment}</InputAdornment> }
              : undefined,
          }}
        />
      )}
    />
  );
}
