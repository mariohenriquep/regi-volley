import { useMutation } from '@tanstack/react-query';
import { useEffect } from 'react';
import {
  CalendarDaysIcon,
  ClipboardCheckIcon,
  HistoryIcon,
  HouseIcon,
  ShieldCheckIcon,
  TicketIcon,
  UserRoundIcon,
} from 'lucide-react';
import { Link, NavLink, Outlet, useMatches } from 'react-router';
import { useAuth } from '@/auth/context';
import { BrandMark } from '@/components/BrandMark';
import { ErrorAlert } from '@/components/ErrorAlert';
import { useIsAdmin } from '@/features/admin/useIsAdmin';
import { useIsStaff } from '@/features/coaching/useIsStaff';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { t } from '@/i18n';
import { LanguageSwitch } from '@/i18n/LanguageSwitch';
import { cn } from '@/lib/utils';
import { UpdatePrompt } from '@/pwa/UpdatePrompt';
import { ThemeSwitch } from '@/theme/ThemeSwitch';

const navLink = 'rounded-sm px-1 py-1 whitespace-nowrap underline-offset-4 hover:underline';

/** Each `label` is a key of `t.nav`, read when rendering so it follows the active language. */
const SECTIONS = [
  { to: '/', label: 'home', icon: HouseIcon, end: true },
  { to: '/sessions', label: 'sessions', icon: CalendarDaysIcon, end: false },
  { to: '/me/plan', label: 'myPlan', icon: TicketIcon, end: false },
] as const;

/** History gives its place to Coaching and Admin when both are shown: five sections fit a phone's bar, six do not. */
const HISTORY = {
  to: '/me/history',
  label: 'history',
  icon: HistoryIcon,
  end: false,
} as const;

/** Only for coaches and administrators: shown when `GET /me` lists one of those roles (see `useIsStaff`). */
const COACHING = {
  to: '/coaching',
  label: 'coaching',
  icon: ClipboardCheckIcon,
  end: false,
} as const;

/** Only for administrators: shown when `GET /me` lists ADMIN (see `useIsAdmin`). */
const ADMIN = {
  to: '/admin',
  label: 'admin',
  icon: ShieldCheckIcon,
  end: false,
} as const;

/** Tailwind needs the whole class name in the source, so each bar size is spelled out. */
const BAR_COLUMNS: Record<number, string> = {
  3: 'grid-cols-3',
  4: 'grid-cols-4',
  5: 'grid-cols-5',
};

/** What a route can tell the shell: `wide` pages (the landing page) use the full width instead of the reading column. */
export interface RouteHandle {
  wide?: boolean;
}

function useWidePage(): boolean {
  return useMatches().some((match) => (match.handle as RouteHandle | undefined)?.wide === true);
}

export function AppLayout() {
  const wide = useWidePage();
  const { status, logout, logoutAll } = useAuth();
  const signOutEverywhere = useMutation({ mutationFn: logoutAll });
  const signedIn = status === 'authenticated';
  const { settled, staff } = useIsStaff();
  const { admin } = useIsAdmin();
  const roleSections = [...(staff ? [COACHING] : []), ...(admin ? [ADMIN] : [])];
  const sections = [...SECTIONS, ...(roleSections.length < 2 ? [HISTORY] : []), ...roleSections];
  const { reset: clearSignOutError } = signOutEverywhere;
  // A failure belongs to the session it happened in: forget it when the user changes (sign-out, sign-in, session end).
  useEffect(() => {
    clearSignOutError();
  }, [status, clearSignOutError]);
  return (
    <div className="flex min-h-dvh flex-col">
      {/* The glass blur sits on a pseudo-element: a backdrop-filter on the header itself would become the containing block
          of the fixed bottom bar on phones and pull it up into the header. */}
      <header className="relative border-b border-border bg-header text-header-foreground before:pointer-events-none before:absolute before:inset-0 before:backdrop-blur-xl before:backdrop-saturate-150">
        {/* The sections bar sits in the header on wide screens and is fixed to the bottom edge on phones: one element,
            so there is a single "Sections" landmark at every width. */}
        <div className="relative mx-auto flex w-full max-w-5xl flex-wrap items-center justify-between gap-x-3 gap-y-2 px-4 py-3">
          <Link
            to="/"
            className="flex items-center gap-2 rounded-sm text-lg font-extrabold tracking-tight outline-none focus-visible:ring-3 focus-visible:ring-highlight/60"
          >
            <span className="inline-flex size-8 items-center justify-center rounded-xl bg-brand text-white shadow-[0_6px_18px_-6px_rgb(88_71_238/0.7)]">
              <BrandMark className="size-5 text-white" />
            </span>
            RegiVolley
          </Link>
          {signedIn && settled && (
            <nav
              aria-label={t.nav.sections}
              className={cn(
                'fixed inset-x-0 bottom-0 z-40 grid border-t bg-header pb-[env(safe-area-inset-bottom)] backdrop-blur-xl backdrop-saturate-150',
                'md:static md:z-auto md:flex md:flex-1 md:gap-1 md:border-0 md:bg-transparent md:pb-0 md:backdrop-blur-none',
                BAR_COLUMNS[sections.length],
              )}
            >
              {sections.map(({ to, label, icon: Icon, end }) => (
                <NavLink
                  key={to}
                  to={to}
                  end={end}
                  className={({ isActive }) =>
                    cn(
                      'relative flex min-h-14 flex-col items-center justify-center gap-0.5 text-xs font-medium outline-none focus-visible:ring-3 focus-visible:ring-inset focus-visible:ring-ring/50',
                      'md:min-h-9 md:flex-row md:gap-1.5 md:rounded-full md:px-3 md:text-sm md:focus-visible:ring-highlight/60',
                      isActive
                        ? 'font-semibold text-primary before:absolute before:inset-x-1/4 before:top-0 before:h-[3px] before:rounded-b-full before:bg-highlight md:bg-primary/12 md:text-primary md:before:inset-x-3 md:before:top-auto md:before:-bottom-1 md:before:rounded-full'
                        : 'text-muted-foreground md:text-header-foreground/80 md:hover:bg-header-foreground/8 md:hover:text-header-foreground',
                    )
                  }
                >
                  <Icon className="size-5 md:size-4" aria-hidden="true" />
                  {t.nav[label]}
                </NavLink>
              ))}
            </nav>
          )}
          {/* The preferences sit at the top on every screen, signed in or not, next to the account menu. */}
          <div className="flex items-center gap-1.5">
            <LanguageSwitch />
            <ThemeSwitch />
            {signedIn && (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="secondary"
                    size="sm"
                    className="h-9 border-border bg-header-foreground/6 px-2.5 text-header-foreground sm:px-3 hover:bg-header-foreground/12 aria-expanded:bg-header-foreground/12 aria-expanded:text-header-foreground"
                  >
                    <UserRoundIcon aria-hidden="true" />
                    <span className="sr-only sm:not-sr-only">{t.nav.account}</span>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent>
                  <DropdownMenuItem asChild>
                    <Link to="/account">{t.nav.myAccount}</Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onSelect={() => {
                      void logout();
                    }}
                  >
                    {t.nav.signOut}
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    disabled={signOutEverywhere.isPending}
                    onSelect={() => {
                      signOutEverywhere.mutate();
                    }}
                  >
                    {t.nav.signOutEverywhere}
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            )}
          </div>
          {/* A visitor's links take a row of their own on a phone, under the brand and the preferences. */}
          {status === 'anonymous' && (
            <nav
              aria-label={t.nav.main}
              className="order-last flex w-full flex-wrap items-center gap-x-3 gap-y-1 text-sm sm:order-none sm:w-auto sm:flex-1 sm:justify-end"
            >
              <Link to="/events" className={navLink}>
                {t.nav.events}
              </Link>
              <Link to="/login" className={navLink}>
                {t.nav.signIn}
              </Link>
              <Link to="/register" className={navLink}>
                {t.nav.registerAssociation}
              </Link>
            </nav>
          )}
        </div>
      </header>
      <UpdatePrompt />
      {signedIn && signOutEverywhere.error && (
        <div className="mx-auto w-full max-w-md px-4 pt-4 md:max-w-xl">
          <ErrorAlert error={signOutEverywhere.error} />
        </div>
      )}
      <main
        className={cn(
          'mx-auto w-full max-w-md flex-1 p-4 md:max-w-xl',
          wide && 'max-w-5xl md:max-w-5xl',
          signedIn && 'pb-28 md:pb-4',
        )}
      >
        <Outlet />
      </main>
      <footer
        className={cn(
          'mx-auto flex w-full max-w-md flex-wrap items-center gap-x-4 gap-y-2 px-4 pb-6 text-sm md:max-w-xl',
          wide && 'max-w-5xl md:max-w-5xl',
          signedIn && 'pb-24 md:pb-6',
        )}
      >
        <Link to="/events" className="text-primary underline underline-offset-4">
          {t.nav.volleyballEvents}
        </Link>
        <Link to="/privacy" className="text-primary underline underline-offset-4">
          {t.nav.privacyPolicy}
        </Link>
      </footer>
    </div>
  );
}
