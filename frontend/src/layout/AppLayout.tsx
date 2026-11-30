import { useMutation } from '@tanstack/react-query';
import { useEffect } from 'react';
import {
  CalendarDaysIcon,
  ClipboardCheckIcon,
  HistoryIcon,
  ShieldCheckIcon,
  TicketIcon,
  UserRoundIcon,
} from 'lucide-react';
import { Link, NavLink, Outlet } from 'react-router';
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
import { cn } from '@/lib/utils';
import { UpdatePrompt } from '@/pwa/UpdatePrompt';

const navLink = 'rounded-sm px-1 py-1 whitespace-nowrap underline-offset-4 hover:underline';

const SECTIONS = [
  { to: '/', label: 'Sessions', icon: CalendarDaysIcon, end: true },
  { to: '/me/plan', label: 'My plan', icon: TicketIcon, end: false },
  { to: '/me/history', label: 'History', icon: HistoryIcon, end: false },
] as const;

/** Only for coaches and administrators: shown when `GET /me` lists one of those roles (see `useIsStaff`). */
const COACHING = {
  to: '/coaching',
  label: 'Coaching',
  icon: ClipboardCheckIcon,
  end: false,
} as const;

/** Only for administrators: shown when `GET /me` lists ADMIN (see `useIsAdmin`). */
const ADMIN = {
  to: '/admin',
  label: 'Admin',
  icon: ShieldCheckIcon,
  end: false,
} as const;

/** Tailwind needs the whole class name in the source, so each bar size is spelled out. */
const BAR_COLUMNS: Record<number, string> = {
  3: 'grid-cols-3',
  4: 'grid-cols-4',
  5: 'grid-cols-5',
};

export function AppLayout() {
  const { status, logout, logoutAll } = useAuth();
  const signOutEverywhere = useMutation({ mutationFn: logoutAll });
  const signedIn = status === 'authenticated';
  const { settled, staff } = useIsStaff();
  const { admin } = useIsAdmin();
  const sections = [...SECTIONS, ...(staff ? [COACHING] : []), ...(admin ? [ADMIN] : [])];
  const { reset: clearSignOutError } = signOutEverywhere;
  // A failure belongs to the session it happened in: forget it when the user changes (sign-out, sign-in, session end).
  useEffect(() => {
    clearSignOutError();
  }, [status, clearSignOutError]);
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="bg-header text-header-foreground">
        {/* The sections bar sits in the header on wide screens and is fixed to the bottom edge on phones: one element,
            so there is a single "Sections" landmark at every width. */}
        <div className="mx-auto flex w-full max-w-5xl items-center justify-between gap-3 px-4 py-3">
          <Link
            to="/"
            className="flex items-center gap-2 rounded-sm text-lg font-extrabold tracking-tight outline-none focus-visible:ring-3 focus-visible:ring-highlight/60"
          >
            <BrandMark />
            RegiVolley
          </Link>
          {signedIn && settled && (
            <nav
              aria-label="Sections"
              className={cn(
                'fixed inset-x-0 bottom-0 z-40 grid border-t bg-card pb-[env(safe-area-inset-bottom)]',
                'md:static md:z-auto md:flex md:flex-1 md:gap-1 md:border-0 md:bg-transparent md:pb-0',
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
                        ? 'font-semibold text-primary before:absolute before:inset-x-1/4 before:top-0 before:h-[3px] before:rounded-b-full before:bg-highlight md:bg-white/15 md:text-header-foreground md:before:inset-x-3 md:before:top-auto md:before:-bottom-1 md:before:rounded-full'
                        : 'text-muted-foreground md:text-header-foreground/80 md:hover:bg-white/10 md:hover:text-header-foreground',
                    )
                  }
                >
                  <Icon className="size-5 md:size-4" aria-hidden="true" />
                  {label}
                </NavLink>
              ))}
            </nav>
          )}
          <nav
            aria-label="Main"
            className="flex flex-wrap items-center justify-end gap-x-3 gap-y-1 text-sm"
          >
            {signedIn && (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="secondary"
                    size="sm"
                    className="h-9 border-white/20 bg-white/10 px-3 text-header-foreground hover:bg-white/20 aria-expanded:bg-white/20 aria-expanded:text-header-foreground"
                  >
                    <UserRoundIcon aria-hidden="true" />
                    Account
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent>
                  <DropdownMenuItem asChild>
                    <Link to="/account">My account</Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onSelect={() => {
                      void logout();
                    }}
                  >
                    Sign out
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    disabled={signOutEverywhere.isPending}
                    onSelect={() => {
                      signOutEverywhere.mutate();
                    }}
                  >
                    Sign out on all devices
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            )}
            {status === 'anonymous' && (
              <>
                <Link to="/events" className={navLink}>
                  Events
                </Link>
                <Link to="/login" className={navLink}>
                  Sign in
                </Link>
                <Link to="/register" className={navLink}>
                  Register an association
                </Link>
              </>
            )}
          </nav>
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
          signedIn && 'pb-28 md:pb-4',
        )}
      >
        <Outlet />
      </main>
      <footer
        className={cn(
          'mx-auto flex w-full max-w-md gap-4 px-4 pb-6 text-sm md:max-w-xl',
          signedIn && 'pb-24 md:pb-6',
        )}
      >
        <Link to="/events" className="text-primary underline underline-offset-4">
          Volleyball events
        </Link>
        <Link to="/privacy" className="text-primary underline underline-offset-4">
          Privacy policy
        </Link>
      </footer>
    </div>
  );
}
