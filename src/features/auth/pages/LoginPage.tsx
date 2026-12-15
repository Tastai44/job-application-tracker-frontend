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

import { useAppSelector } from '@/app/hooks';
import { PasswordField } from '@/components/forms/PasswordField';
import { paths } from '@/routes/paths';
import { selectAuth } from '@/services/auth/authSlice';
import { applyServerErrors, formErrorMessage } from '@/utils/serverFormErrors';

import { useLoginMutation } from '../api/authApi';
import { RETURN_TO_PARAM, safeReturnTo, withReturnTo } from '../returnTo';
import { type LoginValues, loginSchema } from '../schemas';

/** On success the session starts and `GuestLayout` moves on to `returnTo`. */
export function LoginPage() {
  const [login, { isLoading }] = useLoginMutation();
  const { endReason } = useAppSelector(selectAuth);
  const [searchParams] = useSearchParams();
  const returnTo = safeReturnTo(searchParams.get(RETURN_TO_PARAM));
  const [formError, setFormError] = useState<string | null>(null);

  const { control, handleSubmit, setError } = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
    mode: 'onTouched',
  });

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    try {
      await login(values).unwrap();
    } catch (error) {
      // A 401 is the same "Invalid email or password." for unknown emails, wrong passwords and locked accounts.
      const left = applyServerErrors(error, setError, ['email', 'password']);
      if (left) setFormError(formErrorMessage(left));
    }
  });

  return (
    <Box component="form" noValidate onSubmit={(event) => void onSubmit(event)} aria-labelledby="login-title">
      <Typography id="login-title" variant="h4" component="h1" sx={{ mb: 0.5 }}>
        Sign in
      </Typography>
      <Typography variant="body2" sx={{ color: 'text.secondary', mb: 3 }}>
        Welcome back. Sign in to see your applications.
      </Typography>

      {endReason === 'expired' && !formError && (
        <Alert severity="info" sx={{ mb: 2 }}>
          Your session has expired. Please sign in again.
        </Alert>
      )}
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
              autoComplete="current-password"
              required
              error={!!fieldState.error}
              helperText={fieldState.error?.message}
            />
          )}
        />
        <Button type="submit" variant="contained" size="large" loading={isLoading} fullWidth>
          Sign in
        </Button>
      </Box>

      <Typography variant="body2" sx={{ mt: 3, textAlign: 'center', color: 'text.secondary' }}>
        New here?{' '}
        <Link component={RouterLink} to={withReturnTo(paths.register, returnTo)}>
          Create an account
        </Link>
      </Typography>
    </Box>
  );
}
