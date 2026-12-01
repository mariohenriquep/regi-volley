import { ErrorAlert } from '@/components/ErrorAlert';
import { Button } from '@/components/ui/button';
import type { AdminNotice } from '../useAdminNotice';
import type { MemberDetail } from './model';
import { useResendActivationLink } from './useMemberMutations';
import { t } from '@/i18n';

/**
 * Whether the member has set a password (P7). While they have not, an administrator can send the link again. The API
 * answers the same 202 whether or not a link went out, so the notice promises nothing more than that.
 */
export function AccountSection({ member, notice }: { member: MemberDetail; notice: AdminNotice }) {
  const resend = useResendActivationLink(member.id);
  if (member.accountActivated === undefined) return null;
  const canResend = !member.accountActivated && member.status === 'ACTIVE';

  return (
    <section aria-labelledby="account-heading" className="grid gap-3">
      <h2 id="account-heading" className="text-lg font-semibold">
        {t.memberAccount.title}
      </h2>
      <p>{member.accountActivated ? t.memberAccount.activated : t.memberAccount.notActivated}</p>
      {canResend && (
        <>
          <p className="text-sm text-muted-foreground">{t.memberAccount.resendHint}</p>
          {resend.error && <ErrorAlert error={resend.error} />}
          <Button
            variant="outline"
            className="h-11"
            disabled={resend.isPending}
            onClick={(event) => {
              notice.remember(event.currentTarget);
              resend.reset();
              resend.mutate(undefined, {
                onSuccess: () => {
                  notice.announce({
                    text: t.memberAccount.resent(member.name),
                  });
                },
              });
            }}
          >
            {resend.isPending ? t.memberAccount.sending : t.memberAccount.resend}
          </Button>
        </>
      )}
    </section>
  );
}
