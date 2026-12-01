import {
  BuildingIcon,
  CalendarRangeIcon,
  EuroIcon,
  ChevronRightIcon,
  LayersIcon,
  PartyPopperIcon,
  SettingsIcon,
  TicketIcon,
  UserCheckIcon,
  UsersIcon,
} from 'lucide-react';
import type { ComponentType } from 'react';
import { Link } from 'react-router';
import { Loading } from '@/components/Loading';
import { usePageTitle } from '@/lib/usePageTitle';
import { NotAdmin } from './NotAdmin';
import { useIsAdmin } from './useIsAdmin';
import { t } from '@/i18n';

/** `key` names the screen's texts in `t.admin.screens`, read when rendering so they follow the active language. */
const SCREENS: {
  to: string;
  key: keyof typeof t.admin.screens;
  icon: ComponentType<{ className?: string }>;
}[] = [
  {
    to: '/admin/join-requests',
    key: 'joinRequests',
    icon: UserCheckIcon,
  },
  {
    to: '/admin/members',
    key: 'members',
    icon: UsersIcon,
  },
  {
    to: '/admin/payments',
    key: 'payments',
    icon: EuroIcon,
  },
  {
    to: '/admin/events',
    key: 'events',
    icon: PartyPopperIcon,
  },
  {
    to: '/admin/settings',
    key: 'settings',
    icon: SettingsIcon,
  },
  {
    to: '/admin/setup/levels',
    key: 'levels',
    icon: LayersIcon,
  },
  {
    to: '/admin/setup/venues',
    key: 'venues',
    icon: BuildingIcon,
  },
  {
    to: '/admin/setup/groups',
    key: 'groups',
    icon: CalendarRangeIcon,
  },
  {
    to: '/admin/setup/plans',
    key: 'plans',
    icon: TicketIcon,
  },
];

/** The administrator's home: one link to each admin screen. */
export function AdminPage() {
  usePageTitle(t.admin.title);
  const { settled, admin } = useIsAdmin();
  if (!settled) return <Loading />;
  if (!admin) return <NotAdmin />;
  return (
    <section className="grid gap-4">
      <h1 className="text-2xl font-semibold">{t.admin.title}</h1>
      <ul className="grid gap-3">
        {SCREENS.map(({ to, key, icon: Icon }) => (
          <li key={to}>
            <Link
              to={to}
              className="flex items-center gap-3 surface p-4 outline-none hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              <Icon className="size-6 shrink-0 text-primary" aria-hidden="true" />
              <span className="grid flex-1 gap-0.5">
                <span className="text-base font-semibold">{t.admin.screens[key].title}</span>
                <span className="text-sm text-muted-foreground">{t.admin.screens[key].hint}</span>
              </span>
              <ChevronRightIcon className="size-5 text-muted-foreground" aria-hidden="true" />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
