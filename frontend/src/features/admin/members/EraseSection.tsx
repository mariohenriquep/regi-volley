import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '../ConfirmDialog';
import type { AdminNotice } from '../useAdminNotice';
import type { MemberDetail } from './model';
import { useEraseMember } from './useMemberMutations';

/**
 * RGPD erasure at the person's request, for a deactivated member only (the API refuses an active one). Asks first and says it
 * cannot be undone. The name, email and phone become placeholders and the sign-in account is deleted; attendance and payments
 * stay, without the name. When the sign-in step failed, the notice offers to finish it.
 */
export function EraseSection({ member, notice }: { member: MemberDetail; notice: AdminNotice }) {
  const [asking, setAsking] = useState(false);
  const erase = useEraseMember(member.id);
  if (member.status === 'ACTIVE' || member.anonymised) return null;

  const run = (onDone?: () => void) => {
    erase.mutate(undefined, {
      onSuccess: ({ credentialsErased }) => {
        onDone?.();
        if (credentialsErased) {
          notice.announce({ text: `${member.name}’s personal data was erased.` });
          return;
        }
        notice.announce({
          tone: 'warning',
          text: (
            <>
              The personal data was erased, but the sign-in account could not be removed yet.{' '}
              <Button
                variant="outline"
                size="sm"
                className="h-9"
                onClick={() => {
                  run();
                }}
              >
                Try again
              </Button>
            </>
          ),
        });
      },
    });
  };

  return (
    <section aria-labelledby="erase-heading" className="grid gap-3">
      <h2 id="erase-heading" className="text-lg font-semibold">
        Erase personal data
      </h2>
      <p className="text-sm text-muted-foreground">
        When a person asks for their data to be erased: their name, email and phone are removed and
        they can no longer sign in. Attendance and payments are kept without their name.
      </p>
      <Button
        variant="destructive"
        className="h-11"
        onClick={(event) => {
          notice.remember(event.currentTarget);
          erase.reset();
          setAsking(true);
        }}
      >
        Erase personal data
      </Button>

      <ConfirmDialog
        open={asking}
        title={`Erase ${member.name}’s personal data?`}
        description={
          <>
            <span className="block">
              Their name, email and phone are replaced and their sign-in account is deleted.
            </span>
            <span className="block font-medium">This cannot be undone.</span>
          </>
        }
        confirmLabel="Erase"
        cancelLabel="Keep data"
        pendingLabel="Erasing…"
        destructive
        pending={erase.isPending}
        error={erase.error}
        onConfirm={() => {
          run(() => {
            setAsking(false);
          });
        }}
        onClose={() => {
          setAsking(false);
        }}
        onCloseAutoFocus={notice.onCloseAutoFocus}
      />
    </section>
  );
}
