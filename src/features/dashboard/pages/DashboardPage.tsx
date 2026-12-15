import { PageHeader } from '@/components/common/PageHeader';
import { PlannedFeature } from '@/components/feedback/PlannedFeature';

export function DashboardPage() {
  return (
    <>
      <PageHeader title="Dashboard" description="An overview of your job search." />
      <PlannedFeature
        feature="Dashboard"
        phase={6}
        description="Totals by status, monthly trends, conversion rates and your next interviews, from your own data."
      />
    </>
  );
}
