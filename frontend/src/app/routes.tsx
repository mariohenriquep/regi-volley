import { redirect, type RouteObject } from 'react-router';
import { PublicOnly, RequireAuth } from '@/auth/guards';
import { Loading } from '@/components/Loading';
import { AppLayout, type RouteHandle } from '@/layout/AppLayout';
import { accountLinkLoader, neverRevalidate } from '@/pages/accountLink';
import { LoginPage } from '@/pages/LoginPage';
import { NotFoundPage } from '@/pages/NotFoundPage';
import { RouteError } from '@/pages/RouteError';

/**
 * Every screen except the shell, the guards, sign-in and the 404 page loads its code when its route is first visited, so the
 * first download is the app shell and not the whole app. The service worker precaches every chunk (pwa.config.ts), so
 * a visited-once app works from the cache.
 */
export const routes: RouteObject[] = [
  {
    element: <AppLayout />,
    // Only if the shell itself fails; a page that fails is caught below and keeps the header and the bar.
    errorElement: <RouteError />,
    // The first navigation waits for the code of its page.
    HydrateFallback: Loading,
    children: [
      {
        errorElement: <RouteError />,
        children: [
          // The signed-in screens: the dashboard (home), the week of sessions, the plan, the history and, for staff, the coaching section and, for administrators, the admin section.
          {
            element: <RequireAuth />,
            children: [
              {
                index: true,
                handle: { wide: true } satisfies RouteHandle,
                lazy: async () => ({
                  Component: (await import('@/features/dashboard/DashboardPage')).DashboardPage,
                }),
              },
              {
                path: 'sessions',
                lazy: async () => ({
                  Component: (await import('@/features/sessions/SessionsPage')).SessionsPage,
                }),
              },
              {
                path: 'sessions/:sessionId',
                lazy: async () => ({
                  Component: (await import('@/features/sessions/detail/SessionDetailsPage'))
                    .SessionDetailsPage,
                }),
              },
              {
                path: 'coaching',
                lazy: async () => ({
                  Component: (await import('@/features/coaching/CoachingPage')).CoachingPage,
                }),
              },
              {
                path: 'coaching/sessions/:sessionId',
                lazy: async () => ({
                  Component: (await import('@/features/coaching/SessionRosterPage'))
                    .SessionRosterPage,
                }),
              },
              {
                path: 'account',
                lazy: async () => ({
                  Component: (await import('@/features/account/AccountPage')).AccountPage,
                }),
              },
              {
                path: 'admin',
                lazy: async () => ({
                  Component: (await import('@/features/admin/AdminPage')).AdminPage,
                }),
              },
              {
                path: 'admin/join-requests',
                lazy: async () => ({
                  Component: (await import('@/features/admin/joinRequests/JoinRequestsPage'))
                    .JoinRequestsPage,
                }),
              },
              {
                path: 'admin/members',
                lazy: async () => ({
                  Component: (await import('@/features/admin/members/MembersPage')).MembersPage,
                }),
              },
              {
                path: 'admin/members/:memberId',
                lazy: async () => ({
                  Component: (await import('@/features/admin/members/MemberDetailPage'))
                    .MemberDetailPage,
                }),
              },
              {
                path: 'admin/settings',
                lazy: async () => ({
                  Component: (await import('@/features/admin/settings/SettingsPage')).SettingsPage,
                }),
              },
              {
                path: 'admin/events',
                lazy: async () => ({
                  Component: (await import('@/features/admin/events/EventsAdminPage'))
                    .EventsAdminPage,
                }),
              },
              {
                path: 'admin/payments',
                lazy: async () => ({
                  Component: (await import('@/features/admin/payments/PaymentsPage')).PaymentsPage,
                }),
              },
              {
                path: 'admin/subscriptions/:subscriptionId',
                lazy: async () => ({
                  Component: (await import('@/features/admin/payments/SubscriptionPaymentsPage'))
                    .SubscriptionPaymentsPage,
                }),
              },
              // No page of its own: the setup screens are linked from the Admin home.
              { path: 'admin/setup', loader: () => redirect('/admin') },
              {
                path: 'admin/setup/levels',
                lazy: async () => ({
                  Component: (await import('@/features/admin/setup/levels/LevelsPage')).LevelsPage,
                }),
              },
              {
                path: 'admin/setup/venues',
                lazy: async () => ({
                  Component: (await import('@/features/admin/setup/venues/VenuesPage')).VenuesPage,
                }),
              },
              {
                path: 'admin/setup/plans',
                lazy: async () => ({
                  Component: (await import('@/features/admin/setup/plans/PlansPage')).PlansPage,
                }),
              },
              {
                path: 'admin/setup/groups',
                lazy: async () => ({
                  Component: (await import('@/features/admin/setup/groups/GroupsPage')).GroupsPage,
                }),
              },
              {
                path: 'me/plan',
                lazy: async () => ({
                  Component: (await import('@/features/plan/MyPlanPage')).MyPlanPage,
                }),
              },
              {
                path: 'me/history',
                lazy: async () => ({
                  Component: (await import('@/features/history/MyHistoryPage')).MyHistoryPage,
                }),
              },
            ],
          },
          // Visitors only: a signed-in user is sent home.
          {
            element: <PublicOnly />,
            children: [
              // The landing page, where an anonymous visitor of the home page is sent (RequireAuth).
              {
                path: 'welcome',
                handle: { wide: true } satisfies RouteHandle,
                lazy: async () => ({
                  Component: (await import('@/pages/LandingPage')).LandingPage,
                }),
              },
              { path: 'login', element: <LoginPage /> },
              {
                path: 'register',
                lazy: async () => ({
                  Component: (await import('@/features/association/RegisterPage')).RegisterPage,
                }),
              },
              {
                path: 'forgot-password',
                lazy: async () => ({
                  Component: (await import('@/features/account/ForgotPasswordPage'))
                    .ForgotPasswordPage,
                }),
              },
            ],
          },
          // The links in the emails (WEB_ORIGIN/activate#token=..., /reset-password#token=...): open to anyone.
          {
            path: 'activate',
            loader: accountLinkLoader,
            shouldRevalidate: neverRevalidate,
            lazy: async () => ({
              Component: (await import('@/features/account/PasswordLinkPage')).ActivatePage,
            }),
          },
          {
            path: 'reset-password',
            loader: accountLinkLoader,
            shouldRevalidate: neverRevalidate,
            lazy: async () => ({
              Component: (await import('@/features/account/PasswordLinkPage')).ResetPasswordPage,
            }),
          },
          // Public pages: open to everyone, signed in or not.
          {
            path: 'a/:shortName',
            lazy: async () => ({
              Component: (await import('@/features/association/PublicAssociationPage'))
                .PublicAssociationPage,
            }),
          },
          {
            path: 'a/:shortName/join',
            lazy: async () => ({
              Component: (await import('@/features/association/JoinPage')).JoinPage,
            }),
          },
          {
            path: 'events',
            lazy: async () => ({
              Component: (await import('@/features/events/EventsPage')).EventsPage,
            }),
          },
          {
            path: 'privacy',
            lazy: async () => ({
              Component: (await import('@/pages/PrivacyPage')).PrivacyPage,
            }),
          },
          { path: '*', element: <NotFoundPage /> },
        ],
      },
    ],
  },
];
