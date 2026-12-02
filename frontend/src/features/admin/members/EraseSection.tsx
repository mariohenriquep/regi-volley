import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '../ConfirmDialog';
import type { AdminNotice } from '../useAdminNotice';
import type { MemberDetail } from './model';
import { useEraseMember } from './useMemberMutations';
import { t } from '@/i18n';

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
          notice.announce({ text: t.erase.done(member.name) });
          return;
        }
        notice.announce({
          tone: 'warning',
          text: (
            <>
              {t.erase.partly}{' '}
              <Button
                variant="outline"
                size="sm"
                className="h-9"
                onClick={() => {
                  run();
                }}
              >
                {t.erase.retry}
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
        {t.erase.title}
      </h2>
      <p className="text-sm text-muted-foreground">{t.erase.hint}</p>
      <Button
        variant="destructive"
        className="h-11"
        onClick={(event) => {
          notice.remember(event.currentTarget);
          erase.reset();
          setAsking(true);
        }}
      >
        {t.erase.title}
      </Button>

      <ConfirmDialog
        open={asking}
        title={t.erase.ask(member.name)}
        description={
          <>
            <span className="block">{t.erase.what}</span>
            <span className="block font-medium">{t.erase.final}</span>
          </>
        }
        confirmLabel={t.erase.confirm}
        cancelLabel={t.erase.keep}
        pendingLabel={t.erase.pending}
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
