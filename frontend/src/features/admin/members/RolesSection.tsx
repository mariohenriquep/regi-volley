import { useState } from 'react';
import { ErrorAlert } from '@/components/ErrorAlert';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '../ConfirmDialog';
import type { AdminNotice } from '../useAdminNotice';
import type { MemberDetail } from './model';
import { type ManagedRole, useChangeRole } from './useMemberMutations';
import { t } from '@/i18n';

/** Read when rendering, so the names and questions follow the active language. */
const roles = (): {
  role: ManagedRole;
  name: string;
  /** Said in the question that precedes the change; `null` for a role that needs no question. */
  confirm: { grant: string; revoke: string } | null;
}[] => [
  { role: 'COACH', name: t.memberRoles.coach, confirm: null },
  {
    role: 'ADMIN',
    name: t.memberRoles.admin,
    confirm: { grant: t.memberRoles.grantAdmin, revoke: t.memberRoles.revokeAdmin },
  },
];

/**
 * Coach and administrator (US-04, US-20). MEMBER is every member's own role and is not offered. The API refuses taking the
 * last administrator away (409) and a member's last role (422); its message is shown as it wrote it. Giving or taking the
 * administrator role asks first, in a dialog where a refusal is read.
 */
export function RolesSection({ member, notice }: { member: MemberDetail; notice: AdminNotice }) {
  const change = useChangeRole(member.id);
  const [asking, setAsking] = useState<{ role: ManagedRole; grant: boolean } | null>(null);
  const target = roles().find(({ role }) => role === asking?.role);

  const apply = (role: ManagedRole, grant: boolean, onDone?: () => void) => {
    change.mutate(
      { role, grant },
      {
        onSuccess: () => {
          onDone?.();
          notice.announce({ text: roleNotice(member.name, role, grant) });
        },
      },
    );
  };

  return (
    <section aria-labelledby="roles-heading" className="grid gap-3">
      <h2 id="roles-heading" className="text-lg font-semibold">
        {t.memberRoles.title}
      </h2>
      <ul className="grid gap-2">
        <li className="flex items-center justify-between gap-3">
          <span className="font-medium">{t.memberRoles.member}</span>
          <span className="text-sm text-muted-foreground">{t.memberRoles.everyMember}</span>
        </li>
        {roles().map(({ role, name, confirm }) => {
          const held = member.roles.includes(role);
          return (
            <li key={role} className="flex items-center justify-between gap-3">
              <span className="font-medium">{name}</span>
              <Button
                variant={held ? 'outline' : 'default'}
                className="h-11 px-4"
                disabled={change.isPending}
                onClick={(event) => {
                  notice.remember(event.currentTarget);
                  change.reset();
                  if (confirm) setAsking({ role, grant: !held });
                  else apply(role, !held);
                }}
              >
                {held ? t.memberRoles.remove[role] : t.memberRoles.make[role]}
              </Button>
            </li>
          );
        })}
      </ul>
      {asking === null && change.error && <ErrorAlert error={change.error} />}

      <ConfirmDialog
        open={asking !== null && target?.confirm != null}
        title={
          asking?.grant
            ? t.memberRoles.grantTitle(member.name)
            : t.memberRoles.revokeTitle(member.name)
        }
        description={asking?.grant ? target?.confirm?.grant : target?.confirm?.revoke}
        confirmLabel={asking?.grant ? t.memberRoles.grantConfirm : t.memberRoles.revokeConfirm}
        pendingLabel={t.admin.saving}
        destructive={asking?.grant === false}
        pending={change.isPending}
        error={change.error}
        onConfirm={() => {
          if (!asking) return;
          apply(asking.role, asking.grant, () => {
            setAsking(null);
          });
        }}
        onClose={() => {
          setAsking(null);
          change.reset();
        }}
        onCloseAutoFocus={notice.onCloseAutoFocus}
      />
    </section>
  );
}

function roleNotice(member: string, role: ManagedRole, grant: boolean): string {
  if (!grant) return t.memberRoles.removed[role](member);
  return role === 'COACH' ? t.memberRoles.canCoach(member) : t.memberRoles.isAdmin(member);
}
