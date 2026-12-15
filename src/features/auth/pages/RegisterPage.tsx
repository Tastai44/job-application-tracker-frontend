import { zodResolver } from '@hookform/resolvers/zod';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Link from '@mui/material/Link';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { Link as RouterLink, useSearchParams } from 'react-router';

import { PasswordField } from '@/components/forms/PasswordField';
import { paths } from '@/routes/paths';
import { applyServerErrors, formErrorMessage } from '@/utils/serverFormErrors';

import { useRegisterMutation } from '../api/authApi';
import { RETURN_TO_PARAM, safeReturnTo, withReturnTo } from '../returnTo';
import { PASSWORD_RULES, type RegisterValues, registerSchema } from '../schemas';

/** Creates the account and signs straight in; `GuestLayout` then moves on to `returnTo` or the dashboard. */
export function RegisterPage() {
  const [register, { isLoading }] = useRegisterMutation();
  const [searchParams] = useSearchParams();
  const returnTo = safeReturnTo(searchParams.get(RETURN_TO_PARAM));
  const [formError, setFormError] = useState<string | null>(null);

  const { control, handleSubmit, setError } = useForm<RegisterValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: { email: '', password: '', confirmPassword: '' },
    mode: 'onTouched',
  });

  const onSubmit = handleSubmit(async ({ email, password }) => {
    setFormError(null);
    try {
      await register({ email, password }).unwrap();
    } catch (error) {
      const left = applyServerErrors(error, setError, ['email', 'password']);
      if (left?.kind === 'conflict') {
        setError('email', { type: 'server', message: left.message }, { shouldFocus: true });
      } else if (left) {
        setFormError(formErrorMessage(left));
      }
    }
  });

  return (
    <Box
      component="form"
      noValidate
      onSubmit={(event) => void onSubmit(event)}
      aria-labelledby="register-title"
    >
      <Typography id="register-title" variant="h4" component="h1" sx={{ mb: 0.5 }}>
        Create your account
      </Typography>
      <Typography variant="body2" sx={{ color: 'text.secondary', mb: 3 }}>
        Track every application, interview and offer in one place.
      </Typography>

      {formError && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {formError}
        </Alert>
      )}

      <Box sx={{ display: 'grid', gap: 2 }}>
        <Controller
          name="email"
          control={control}
          render={({ field: { ref, ...field }, fieldState }) => (
            <TextField
              {...field}
              inputRef={ref}
              label="Email"
              type="email"
              autoComplete="email"
              autoFocus
              required
              error={!!fieldState.error}
              helperText={fieldState.error?.message}
            />
          )}
        />
        <Controller
          name="password"
          control={control}
          render={({ field: { ref, ...field }, fieldState }) => (
            <PasswordField
              {...field}
              inputRef={ref}
              label="Password"
              autoComplete="new-password"
              required
              error={!!fieldState.error}
              helperText={fieldState.error?.message ?? PASSWORD_RULES}
            />
          )}
        />
        <Controller
          name="confirmPassword"
          control={control}
          render={({ field: { ref, ...field }, fieldState }) => (
            <PasswordField
              {...field}
              inputRef={ref}
              label="Confirm password"
              autoComplete="new-password"
              required
              error={!!fieldState.error}
              helperText={fieldState.error?.message}
            />
          )}
        />
        <Button type="submit" variant="contained" size="large" loading={isLoading} fullWidth>
          Create account
        </Button>
      </Box>

      <Typography variant="body2" sx={{ mt: 3, textAlign: 'center', color: 'text.secondary' }}>
        Already have an account?{' '}
        <Link component={RouterLink} to={withReturnTo(paths.login, returnTo)}>
          Sign in
        </Link>
      </Typography>
    </Box>
  );
}
