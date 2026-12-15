import { createBrowserRouter, type RouteObject } from 'react-router';

import { FullPageLoader } from '@/components/feedback/FullPageLoader';
import { AppLayout } from '@/components/layout/AppLayout';
import { GuestLayout } from '@/features/auth/components/GuestLayout';
import { RequireAuth } from '@/features/auth/components/RequireAuth';
import { SessionGate } from '@/features/auth/components/SessionGate';
import { NotFoundPage } from '@/routes/NotFoundPage';
import { paths, type RouteHandle } from '@/routes/paths';
import { RouteErrorPage } from '@/routes/RouteErrorPage';

const handle = (title: string): RouteHandle => ({ title });

/**
 * Route table. Each feature page is lazy-loaded, so its code (and libraries such as charts or the data grid)
 * downloads only when the route is first visited. Exported separately from the router so tests can mount it in
 * a memory router.
 *
 * `SessionGate` waits for the startup session check. Below it, the login and register pages are for signed-out
 * users only (`GuestLayout`), and everything else requires a session (`RequireAuth`).
 */
export const routes: RouteObject[] = [
  {
    element: <SessionGate />,
    // If the shell itself fails, replace everything.
    errorElement: <RouteErrorPage />,
    hydrateFallbackElement: <FullPageLoader />,
    children: [
      {
        element: <GuestLayout />,
        children: [
          {
            path: paths.login,
            handle: handle('Sign in'),
            lazy: () => import('@/features/auth/pages/LoginPage').then((m) => ({ Component: m.LoginPage })),
          },
          {
            path: paths.register,
            handle: handle('Create account'),
            lazy: () =>
              import('@/features/auth/pages/RegisterPage').then((m) => ({ Component: m.RegisterPage })),
          },
        ],
      },
      {
        path: paths.dashboard,
        element: (
          <RequireAuth>
            <AppLayout />
          </RequireAuth>
        ),
        children: [
          {
            // If a page fails, replace only the page and keep the navigation usable.
            errorElement: <RouteErrorPage />,
            children: [
              {
                index: true,
                handle: handle('Dashboard'),
                lazy: () =>
                  import('@/features/dashboard/pages/DashboardPage').then((m) => ({
                    Component: m.DashboardPage,
                  })),
              },
              {
                path: paths.applications,
                children: [
                  {
                    index: true,
                    handle: handle('Applications'),
                    lazy: () =>
                      import('@/features/applications/pages/ApplicationsPage').then((m) => ({
                        Component: m.ApplicationsPage,
                      })),
                  },
                  {
                    path: 'new',
                    handle: handle('New application'),
                    lazy: () =>
                      import('@/features/applications/pages/ApplicationFormPage').then((m) => ({
                        Component: m.NewApplicationPage,
                      })),
                  },
                  {
                    path: ':applicationId',
                    handle: handle('Application'),
                    lazy: () =>
                      import('@/features/applications/pages/ApplicationDetailsPage').then((m) => ({
                        Component: m.ApplicationDetailsPage,
                      })),
                  },
                  {
                    path: ':applicationId/edit',
                    handle: handle('Edit application'),
                    lazy: () =>
                      import('@/features/applications/pages/ApplicationFormPage').then((m) => ({
                        Component: m.EditApplicationPage,
                      })),
                  },
                ],
              },
              {
                path: paths.companies,
                children: [
                  {
                    index: true,
                    handle: handle('Companies'),
                    lazy: () =>
                      import('@/features/companies/pages/CompaniesPage').then((m) => ({
                        Component: m.CompaniesPage,
                      })),
                  },
                  {
                    path: ':companyId',
                    handle: handle('Company'),
                    lazy: () =>
                      import('@/features/companies/pages/CompanyDetailsPage').then((m) => ({
                        Component: m.CompanyDetailsPage,
                      })),
                  },
                ],
              },
              {
                path: paths.interviews,
                handle: handle('Interviews'),
                lazy: () =>
                  import('@/features/interviews/pages/InterviewsPage').then((m) => ({
                    Component: m.InterviewsPage,
                  })),
              },
              {
                path: paths.profile,
                handle: handle('Profile'),
                lazy: () =>
                  import('@/features/profile/pages/ProfilePage').then((m) => ({ Component: m.ProfilePage })),
              },
              {
                path: paths.settings,
                handle: handle('Settings'),
                lazy: () =>
                  import('@/features/settings/pages/SettingsPage').then((m) => ({
                    Component: m.SettingsPage,
                  })),
              },
              { path: '*', handle: handle('Page not found'), element: <NotFoundPage /> },
            ],
          },
        ],
      },
    ],
  },
];

export function createAppRouter() {
  return createBrowserRouter(routes);
}
