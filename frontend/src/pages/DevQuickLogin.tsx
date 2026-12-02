import { Button } from '@/components/ui/button';
import { t } from '@/i18n';

/**
 * The accounts the API's dev seed creates (README, "Dev data"). Their password is a throwaway for the local dev database, not a
 * secret. This module is only imported behind `import.meta.env.DEV`, so the production build drops it, accounts included.
 */
const DEV_ACCOUNTS = [
  { role: 'admin', email: 'admin@volei-lisboa.test' },
  { role: 'coach', email: 'coach@volei-lisboa.test' },
  { role: 'member', email: 'member@volei-lisboa.test' },
] as const;

const DEV_PASSWORD = 'dev-password-volley';

interface DevQuickLoginProps {
  disabled: boolean;
  onPick: (email: string, password: string) => void;
}

/** Development only: signs in as one of the seeded accounts with one click. */
export function DevQuickLogin({ disabled, onPick }: DevQuickLoginProps) {
  const texts = t.login.devQuickLogin;
  return (
    <section
      aria-labelledby="dev-quick-login"
      className="grid gap-2 rounded-md border border-dashed p-3 text-sm"
    >
      <h2 id="dev-quick-login" className="font-medium">
        {texts.title}
      </h2>
      <p className="text-muted-foreground">{texts.hint}</p>
      <div className="flex flex-wrap gap-2">
        {DEV_ACCOUNTS.map((account) => (
          <Button
            key={account.email}
            type="button"
            variant="outline"
            size="sm"
            disabled={disabled}
            onClick={() => {
              onPick(account.email, DEV_PASSWORD);
            }}
          >
            {texts[account.role]}
          </Button>
        ))}
      </div>
    </section>
  );
}
