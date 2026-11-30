import { Button } from '@/components/ui/button';
import type { AdminNotice } from '../useAdminNotice';
import { errorText } from './errorText';
import type { MemberDetail } from './model';
import { useReactivateMember } from './useMemberMutations';

/**
 * Reactivating a deactivated member: they can sign in and book again. Nothing is lost by it and it can be undone by deactivating,
 * so it asks nothing first. The bookings cancelled when they were deactivated stay cancelled.
 */
export function ReactivateSection({
  member,
  notice,
}: {
  member: MemberDetail;
  notice: AdminNotice;
}) {
  const reactivate = useReactivateMember(member.id);
  if (member.status === 'ACTIVE' || member.anonymised) return null;

  return (
    <section aria-labelledby="reactivate-heading" className="grid gap-3">
      <h2 id="reactivate-heading" className="text-lg font-semibold">
        Reactivate
      </h2>
      <p className="text-sm text-muted-foreground">
        They can sign in and book again. Bookings cancelled when they were deactivated stay
        cancelled.
      </p>
      {reactivate.error && (
        <p role="alert" className="text-sm text-destructive">
          {errorText(reactivate.error)}
        </p>
      )}
      <Button
        className="h-11"
        disabled={reactivate.isPending}
        onClick={() => {
          reactivate.mutate(undefined, {
            onSuccess: () => {
              notice.announce({ text: `${member.name} was reactivated.` });
            },
          });
        }}
      >
        {reactivate.isPending ? 'Reactivating…' : 'Reactivate member'}
      </Button>
    </section>
  );
}
