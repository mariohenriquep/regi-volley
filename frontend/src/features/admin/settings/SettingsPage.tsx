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

const LABELS: Record<string, string> = {
  'settings-name': 'Name',
  'settings-nif': 'NIF',
  'settings-locality': 'Locality',
  'settings-email': 'Contact email',
  'settings-window': 'Bookings open (days before)',
  'settings-cancellation': 'Free cancellation (hours before)',
  'settings-noshow': 'No-show warning (per month)',
  'settings-generation': 'Sessions created (weeks ahead)',
};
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

const RULES: { name: RuleName; id: string; hint: string }[] = [
  {
    name: 'bookingWindowDays',
    id: 'settings-window',
    hint: 'Members can book a session from this many days before it starts.',
  },
  {
    name: 'freeCancellationHours',
    id: 'settings-cancellation',
    hint: 'Cancelling later than this counts the credit as used. 0 means free until the start.',
  },
  {
    name: 'noShowLimit',
    id: 'settings-noshow',
    hint: 'Reaching this many no-shows in a month warns the member and the administrators.',
  },
  {
    name: 'sessionGenerationWeeks',
    id: 'settings-generation',
    hint: 'How far ahead the daily run creates the sessions of every group.',
  },
];

/**
 * The association's details and rules (US-01, RN-01, RN-03, RN-10, RN-11), for administrators: one form, saved at once. The short
 * name is the public address and cannot change. The new rules apply from now on, also to the deadlines of existing bookings; the
 * form says so.
 */
export function SettingsPage() {
  const settings = useSettings();
  return (
    <SetupScreen title="Association settings" forbidden={isForbidden(settings.error)}>
      <QueryState query={settings} loadingLabel="Loading the settings">
        {(data) =>
          data ? <SettingsForm settings={data} /> : <p>The settings could not be shown.</p>
        }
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
    if (!name.trim()) missing['settings-name'] = 'Enter the association name';
    if (!locality.trim()) missing['settings-locality'] = 'Enter the locality';
    if (!email.trim()) missing['settings-email'] = 'Enter the contact email';
    const numbers = {} as Record<RuleName, number>;
    for (const rule of RULES) {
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
          notice.announce({ text: 'The settings were saved. The new rules apply from now on.' });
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
      <ErrorSummary problems={problems} labels={LABELS} />

      <section aria-labelledby="details-heading" className="grid gap-4">
        <h2 id="details-heading" className="text-lg font-semibold">
          Details
        </h2>
        <p className="text-sm text-muted-foreground">
          Public address:{' '}
          <span className="font-medium text-foreground">/a/{settings.shortName}</span> (it cannot
          change).
        </p>
        <TextField
          id="settings-name"
          label="Name"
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
          label="NIF"
          hint="Optional."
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
          label="Locality"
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
          label="Contact email"
          hint="Shown on the public page."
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
          Booking rules
        </h2>
        <p className="text-sm text-muted-foreground">
          Changes apply from now on, also to the cancellation deadline of bookings already made.
        </p>
        {RULES.map((rule) => {
          const { min, max } = RULE_LIMITS[rule.name];
          return (
            <TextField
              key={rule.name}
              id={rule.id}
              label={LABELS[rule.id] ?? rule.name}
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
        {save.isPending ? 'Saving…' : 'Save settings'}
      </Button>
    </form>
  );
}
