import {
  BriefcaseBusiness,
  Building2,
  CalendarClock,
  LayoutDashboard,
  type LucideIcon,
  Settings,
  UserRound,
} from 'lucide-react';

import { paths } from '@/routes/paths';

export interface NavItem {
  label: string;
  to: string;
  icon: LucideIcon;
  /** Match only the exact path (for "/"), not its children. */
  end?: boolean;
}

/**
 * Sidebar navigation. There is no "Notes" item: the backend keeps notes per application only (no endpoint lists
 * them all), so notes are managed on each application's details page. See docs/api-integration-spec.md §10.
 */
export const primaryNavItems: readonly NavItem[] = [
  { label: 'Dashboard', to: paths.dashboard, icon: LayoutDashboard, end: true },
  { label: 'Applications', to: paths.applications, icon: BriefcaseBusiness },
  { label: 'Companies', to: paths.companies, icon: Building2 },
  { label: 'Interviews', to: paths.interviews, icon: CalendarClock },
];

export const secondaryNavItems: readonly NavItem[] = [
  { label: 'Profile', to: paths.profile, icon: UserRound },
  { label: 'Settings', to: paths.settings, icon: Settings },
];
