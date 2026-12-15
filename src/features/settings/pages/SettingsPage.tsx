import Card from '@mui/material/Card';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { type ReactNode, useId } from 'react';

import { PageHeader } from '@/components/common/PageHeader';
import { ThemeModeSelector } from '@/components/common/ThemeModeControls';
import { ApiStatus } from '@/components/feedback/ApiStatus';

export function SettingsPage() {
  return (
    <>
      <PageHeader title="Settings" description="Preferences for this browser." />
      <Stack spacing={2}>
        <SettingsSection
          title="Appearance"
          description="Choose a theme, or follow your system setting. Saved in this browser."
        >
          <ThemeModeSelector />
        </SettingsSection>
        <SettingsSection title="API connection" description="Whether the app can reach the Job Tracker API.">
          <ApiStatus />
        </SettingsSection>
      </Stack>
    </>
  );
}

interface SettingsSectionProps {
  title: string;
  description: string;
  children: ReactNode;
}

function SettingsSection({ title, description, children }: SettingsSectionProps) {
  const headingId = useId();
  return (
    <Card component="section" aria-labelledby={headingId} sx={{ p: { xs: 2, sm: 3 } }}>
      <Typography id={headingId} variant="h4" component="h2">
        {title}
      </Typography>
      <Typography variant="body2" sx={{ color: 'text.secondary', mt: 0.5, mb: 2 }}>
        {description}
      </Typography>
      {children}
    </Card>
  );
}
