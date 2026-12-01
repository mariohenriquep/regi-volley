import type { Role } from '@/auth/useMe';
import { Badge } from '@/components/ui/badge';
import { labelOf, t } from '@/i18n';

const STATUS = new Map<string, 'success' | 'secondary'>([
  ['ACTIVE', 'success'],
  ['INACTIVE', 'secondary'],
]);

/** The member's status in words; a status this version does not know is shown as the API wrote it. */
export function StatusBadge({ status }: { status: string }) {
  return (
    <Badge variant={STATUS.get(status) ?? 'outline'}>
      {labelOf(t.members.statuses, status) ?? status}
    </Badge>
  );
}

const ROLES = new Map<Role, 'outline' | 'default'>([
  ['MEMBER', 'outline'],
  ['COACH', 'default'],
  ['ADMIN', 'default'],
]);

/** One badge per role, in the order the API gave them. */
export function RoleBadges({ roles }: { roles: readonly Role[] }) {
  return (
    <>
      {roles.map((role) => {
        return (
          <Badge key={role} variant={ROLES.get(role) ?? 'outline'}>
            {labelOf(t.members.roles, role) ?? role}
          </Badge>
        );
      })}
    </>
  );
}
