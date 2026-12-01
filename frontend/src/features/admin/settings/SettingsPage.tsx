import { useState } from 'react';
import { ErrorSummary } from '@/components/form/ErrorSummary';
import { TextField } from '@/components/form/TextField';
import { QueryState } from '@/components/QueryState';
import { Button } from '@/components/ui/button';
import { isForbidden } from '../forbidden';
import { SetupScreen } from '../setup/SetupScreen';
import { wholeNumber, wholeNumberHint } from '../setup/numbers';
import { useFormProblems } from '../setup/useFormProblems';
import { useAdminNotice } from '../useAdminNotice';
import {
  MAX_EMAIL,
  MAX_LOCALITY,
  MAX_NAME,
  MAX_NIF,
  RULE_LIMITS,
  type RuleName,
  type Settings,
} from './model';
import { useSaveSettings, useSettings } from './useSettings';
import { t } from '@/i18n';

const labels = (): Record<string, string> => ({
  'settings-name': t.settings.name,
  'settings-nif': t.settings.nif,
  'settings-locality': t.settings.locality,
  'settings-email': t.settings.email,
  'settings-window': t.settings.window,
  'settings-cancellation': t.settings.cancellation,
  'settings-noshow': t.settings.noShow,
  'settings-generation': t.settings.generation,
});
// A 400 names the request property, a 422 the rule's label: both meet in one normalised key.
const FIELD_MAP = {
  name: 'settings-name',
  associationname: 'settings-name',
  nif: 'settings-nif',
  locality: 'settings-locality',
  contactemail: 'settings-email',
  email: 'settings-email',
  bookingwindowdays: 'settings-window',
  freecancellationhours: 'settings-cancellation',
  noshowlimit: 'settings-noshow',
  sessiongenerationweeks: 'settings-generation',
};

const rulesList = (): { name: RuleName; id: string; hint: string }[] => [
  { name: 'bookingWindowDays', id: 'settings-window', hint: t.settings.windowHint },
  { name: 'freeCancellationHours', id: 'settings-cancellation', hint: t.settings.cancellationHint },
  { name: 'noShowLimit', id: 'settings-noshow', hint: t.settings.noShowHint },
  { name: 'sessionGenerationWeeks', id: 'settings-generation', hint: t.settings.generationHint },
];

/**
 * The association's details and rules (US-01, RN-01, RN-03, RN-10, RN-11), for administrators: one form, saved at once. The short
 * name is the public address and cannot change. The new rules apply from now on, also to the deadlines of existing bookings; the
 * form says so.
 */
export function SettingsPage() {
  const settings = useSettings();
  return (
    <SetupScreen title={t.settings.title} forbidden={isForbidden(settings.error)}>
      <QueryState query={settings} loadingLabel={t.settings.loading}>
        {(data) => (data ? <SettingsForm settings={data} /> : <p>{t.settings.cannotShow}</p>)}
      </QueryState>
    </SetupScreen>
  );
}

type RuleTexts = Record<RuleName, string>;

function SettingsForm({ settings }: { settings: Settings }) {
  const save = useSaveSettings();
  const notice = useAdminNotice();
  const [name, setName] = useState(settings.name);
  const [nif, setNif] = useState(settings.nif);
  const [locality, setLocality] = useState(settings.locality);
  const [email, setEmail] = useState(settings.contactEmail);
  const [rules, setRules] = useState<RuleTexts>({
    bookingWindowDays: String(settings.bookingWindowDays),
    freeCancellationHours: String(settings.freeCancellationHours),
    noShowLimit: String(settings.noShowLimit),
    sessionGenerationWeeks: String(settings.sessionGenerationWeeks),
  });
  const { problems, fail, clear } = useFormProblems(save.error, FIELD_MAP);

  const submit = () => {
    const missing: Record<string, string> = {};
    if (!name.trim()) missing['settings-name'] = t.settings.enterName;
    if (!locality.trim()) missing['settings-locality'] = t.settings.enterLocality;
    if (!email.trim()) missing['settings-email'] = t.settings.enterEmail;
    const numbers = {} as Record<RuleName, number>;
    for (const rule of rulesList()) {
      const { min, max } = RULE_LIMITS[rule.name];
      const value = wholeNumber(rules[rule.name], min, max);
      if (value === null) missing[rule.id] = wholeNumberHint(min, max);
      else numbers[rule.name] = value;
    }
    if (Object.keys(missing).length > 0) {
      fail(missing);
      return;
    }
    clear();
    notice.clear();
    save.mutate(
      {
        name: name.trim(),
        ...(nif.trim() ? { nif: nif.trim() } : {}),
        locality: locality.trim(),
        contactEmail: email.trim(),
        ...numbers,
      },
      {
        onSuccess: () => {
          notice.announce({ text: t.settings.saved });
        },
      },
    );
  };

  return (
    <form
      noValidate
      method="post"
      className="grid gap-6"
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
    >
      {notice.notice}
      <ErrorSummary problems={problems} labels={labels()} />

      <section aria-labelledby="details-heading" className="grid gap-4">
        <h2 id="details-heading" className="text-lg font-semibold">
          {t.settings.details}
        </h2>
        <p className="text-sm text-muted-foreground">
          {t.settings.publicAddress}{' '}
          <span className="font-medium text-foreground">/a/{settings.shortName}</span>{' '}
          {t.settings.cannotChange}
        </p>
        <TextField
          id="settings-name"
          label={t.settings.name}
          maxLength={MAX_NAME}
          required
          value={name}
          error={problems?.fields['settings-name']}
          onChange={(event) => {
            setName(event.target.value);
          }}
        />
        <TextField
          id="settings-nif"
          label={t.settings.nif}
          hint={t.settings.optional}
          inputMode="numeric"
          maxLength={MAX_NIF}
          value={nif}
          error={problems?.fields['settings-nif']}
          onChange={(event) => {
            setNif(event.target.value);
          }}
        />
        <TextField
          id="settings-locality"
          label={t.settings.locality}
          maxLength={MAX_LOCALITY}
          required
          value={locality}
          error={problems?.fields['settings-locality']}
          onChange={(event) => {
            setLocality(event.target.value);
          }}
        />
        <TextField
          id="settings-email"
          label={t.settings.email}
          hint={t.settings.emailHint}
          type="email"
          autoComplete="off"
          maxLength={MAX_EMAIL}
          required
          value={email}
          error={problems?.fields['settings-email']}
          onChange={(event) => {
            setEmail(event.target.value);
          }}
        />
      </section>

      <section aria-labelledby="rules-heading" className="grid gap-4">
        <h2 id="rules-heading" className="text-lg font-semibold">
          {t.settings.rules}
        </h2>
        <p className="text-sm text-muted-foreground">{t.settings.rulesHint}</p>
        {rulesList().map((rule) => {
          const { min, max } = RULE_LIMITS[rule.name];
          return (
            <TextField
              key={rule.name}
              id={rule.id}
              label={labels()[rule.id] ?? rule.name}
              hint={rule.hint}
              type="number"
              inputMode="numeric"
              min={min}
              max={max}
              required
              value={rules[rule.name]}
              error={problems?.fields[rule.id]}
              onChange={(event) => {
                const value = event.target.value;
                setRules((current) => ({ ...current, [rule.name]: value }));
              }}
            />
          );
        })}
      </section>

      <Button type="submit" size="lg" className="h-11 w-fit" disabled={save.isPending}>
        {save.isPending ? t.settings.saving : t.settings.save}
      </Button>
    </form>
  );
}
