import { useMutation } from '@tanstack/react-query';
import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react';
import { type SubmitEvent, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { ApiError, unwrap } from '@/api/errors';
import { useAuth } from '@/auth/context';
import { Confirmation } from '@/components/Confirmation';
import { ErrorSummary } from '@/components/form/ErrorSummary';
import { PolicyConsent } from '@/components/form/PolicyConsent';
import {
  type FieldMap,
  type FormProblems,
  fromApiError,
  fromClient,
} from '@/components/form/problems';
import { TextField } from '@/components/form/TextField';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { EMAIL_SHAPE } from '@/lib/email';
import { POLICY_VERSION } from '@/lib/privacy';
import { usePageTitle } from '@/lib/usePageTitle';
import { t } from '@/i18n';

/** Limits of the API's request (docs/api/openapi.json): the inputs stop there, the API stays the authority. */
const MAX = {
  name: 100,
  shortName: 40,
  nif: 20,
  locality: 100,
  email: 254,
  phone: 30,
  levelName: 50,
  levels: 20,
} as const;

/** Read when rendering, so the summary follows the active language. */
const labels = (): Record<string, string> => ({
  name: t.register.name,
  shortName: t.register.shortName,
  nif: t.register.nif,
  locality: t.register.locality,
  contactEmail: t.register.contactEmail,
  levels: t.register.levels,
  founderName: t.register.founderName,
  founderEmail: t.register.founderEmail,
  founderPhone: t.register.founderPhone,
  consent: t.register.consent,
});

/** The API names a field by the request property (400) or by the rule's label (422): both meet here. */
const FIELD_MAP: FieldMap = {
  name: 'founderName',
  associationname: 'name',
  shortname: 'shortName',
  nif: 'nif',
  locality: 'locality',
  contactemail: 'contactEmail',
  levelnames: 'levels',
  levelname: 'levels',
  foundername: 'founderName',
  founderemail: 'founderEmail',
  founderphone: 'founderPhone',
  phone: 'founderPhone',
  consentaccepted: 'consent',
};

interface Level {
  key: number;
  name: string;
}

/** The address the public page will have, as a visitor will see it. Display only: the API normalises and decides. */
const previewOf = (shortName: string) => shortName.trim().toLowerCase();

/** Register an association (US-01): the founder becomes its first administrator once they activate their account. */
export function RegisterPage() {
  const { publicApi } = useAuth();
  usePageTitle(t.register.title);

  const [values, setValues] = useState({
    name: '',
    shortName: '',
    nif: '',
    locality: '',
    contactEmail: '',
    founderName: '',
    founderEmail: '',
    founderPhone: '',
  });
  const [levels, setLevels] = useState<Level[]>([{ key: 0, name: '' }]);
  const nextKey = useRef(1);
  const [focusKey, setFocusKey] = useState<number | null>(null);
  const [consent, setConsent] = useState(false);
  const [problems, setProblems] = useState<FormProblems | null>(null);

  const register = useMutation({
    mutationFn: () =>
      unwrap(
        publicApi.POST('/api/v1/public/associations', {
          body: {
            ...values,
            nif: values.nif.trim() || undefined,
            levelNames: levels.map((level) => level.name),
            consentAccepted: consent,
            policyVersion: POLICY_VERSION,
          },
        }),
      ),
    onError: (error) => {
      // The only conflict registering can raise is a short name that is taken.
      if (error instanceof ApiError && error.status === 409) {
        setProblems({
          fields: { shortName: error.message },
          general: [],
          requestId: error.requestId,
        });
      } else {
        setProblems(fromApiError(error, FIELD_MAP));
      }
    },
  });

  useEffect(() => {
    if (focusKey !== null) document.getElementById(`level-${String(focusKey)}`)?.focus();
  }, [focusKey]);

  if (register.isSuccess) {
    const publicPage = register.data.shortName;
    return (
      <Confirmation title={t.register.doneTitle}>
        <p>{t.register.doneBody}</p>
        {publicPage && (
          <p>
            {t.register.meanwhile}{' '}
            <Link
              to={`/a/${encodeURIComponent(publicPage)}`}
              className="text-primary underline underline-offset-4"
            >
              {t.register.yourPublicPage}
            </Link>{' '}
            {t.register.isOnline}
          </p>
        )}
        <Link to="/login" className="w-fit text-primary underline underline-offset-4">
          {t.register.signIn}
        </Link>
      </Confirmation>
    );
  }

  const set = (field: keyof typeof values) => (event: { target: { value: string } }) => {
    setValues((current) => ({ ...current, [field]: event.target.value }));
  };

  const moveLevel = (index: number, by: -1 | 1) => {
    setLevels((current) => {
      const next = [...current];
      const [moved] = next.splice(index, 1);
      if (moved) next.splice(index + by, 0, moved);
      return next;
    });
  };

  const addLevel = () => {
    const key = nextKey.current;
    nextKey.current += 1;
    setLevels((current) => [...current, { key, name: '' }]);
    setFocusKey(key);
  };

  const onSubmit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    const missing: Record<string, string> = {};
    if (!values.name.trim()) missing.name = t.register.enterName;
    if (!values.shortName.trim()) missing.shortName = t.register.enterShortName;
    if (!values.locality.trim()) missing.locality = t.register.enterLocality;
    if (!values.contactEmail.trim()) missing.contactEmail = t.register.enterContactEmail;
    else if (!EMAIL_SHAPE.test(values.contactEmail.trim()))
      missing.contactEmail = t.register.enterValidEmail;
    if (levels.some((level) => !level.name.trim())) missing.levels = t.register.nameEveryLevel;
    if (!values.founderName.trim()) missing.founderName = t.register.enterYourName;
    if (!values.founderEmail.trim()) missing.founderEmail = t.register.enterYourEmail;
    else if (!EMAIL_SHAPE.test(values.founderEmail.trim()))
      missing.founderEmail = t.register.enterValidEmail;
    if (!values.founderPhone.trim()) missing.founderPhone = t.register.enterYourPhone;
    if (!consent) missing.consent = t.register.acceptPolicy;
    if (Object.keys(missing).length > 0) {
      setProblems(fromClient(missing));
      return;
    }
    setProblems(null);
    register.mutate();
  };

  const preview = previewOf(values.shortName);

  return (
    <section className="grid gap-4">
      <div className="grid gap-1">
        <h1 className="text-2xl font-semibold">{t.register.title}</h1>
        <p>{t.register.intro}</p>
      </div>
      <form className="grid gap-4" method="post" onSubmit={onSubmit} noValidate>
        <ErrorSummary problems={problems} labels={labels()} />

        <TextField
          id="name"
          label={t.register.name}
          autoComplete="organization"
          maxLength={MAX.name}
          required
          value={values.name}
          onChange={set('name')}
          error={problems?.fields.name}
        />
        <TextField
          id="shortName"
          label={t.register.shortName}
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          maxLength={MAX.shortName}
          required
          value={values.shortName}
          onChange={set('shortName')}
          hint={preview ? `${window.location.origin}/a/${preview}` : t.register.shortNameHint}
          error={problems?.fields.shortName}
        />
        <TextField
          id="nif"
          label={t.register.nifOptional}
          inputMode="numeric"
          maxLength={MAX.nif}
          value={values.nif}
          onChange={set('nif')}
          error={problems?.fields.nif}
        />
        <TextField
          id="locality"
          label={t.register.locality}
          autoComplete="address-level2"
          maxLength={MAX.locality}
          required
          value={values.locality}
          onChange={set('locality')}
          error={problems?.fields.locality}
        />
        <TextField
          id="contactEmail"
          label={t.register.contactEmail}
          type="email"
          maxLength={MAX.email}
          required
          value={values.contactEmail}
          onChange={set('contactEmail')}
          hint={t.register.contactEmailHint}
          error={problems?.fields.contactEmail}
        />

        <fieldset
          id="levels"
          tabIndex={-1}
          aria-describedby="levels-hint"
          className="grid gap-3 outline-none"
        >
          <legend className="mb-1 text-sm font-medium">{t.register.levels}</legend>
          <p id="levels-hint" className="text-sm text-muted-foreground">
            {t.register.levelsHint}
          </p>
          {levels.map((level, index) => (
            <div key={level.key} className="grid gap-2">
              <Label htmlFor={`level-${String(level.key)}`}>{t.register.level(index + 1)}</Label>
              <div className="flex items-center gap-1">
                <Input
                  id={`level-${String(level.key)}`}
                  className="h-10"
                  maxLength={MAX.levelName}
                  value={level.name}
                  onChange={(event) => {
                    setLevels((current) =>
                      current.map((item) =>
                        item.key === level.key ? { ...item, name: event.target.value } : item,
                      ),
                    );
                  }}
                />
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  className="size-10"
                  aria-label={t.register.moveUp(index + 1)}
                  disabled={index === 0}
                  onClick={() => {
                    moveLevel(index, -1);
                  }}
                >
                  <ArrowUp aria-hidden="true" />
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  className="size-10"
                  aria-label={t.register.moveDown(index + 1)}
                  disabled={index === levels.length - 1}
                  onClick={() => {
                    moveLevel(index, 1);
                  }}
                >
                  <ArrowDown aria-hidden="true" />
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  className="size-10"
                  aria-label={t.register.remove(index + 1)}
                  disabled={levels.length === 1}
                  onClick={() => {
                    setLevels((current) => current.filter((item) => item.key !== level.key));
                  }}
                >
                  <Trash2 aria-hidden="true" />
                </Button>
              </div>
            </div>
          ))}
          {problems?.fields.levels && (
            <p className="text-sm text-destructive">{problems.fields.levels}</p>
          )}
          <Button
            type="button"
            variant="outline"
            disabled={levels.length >= MAX.levels}
            onClick={addLevel}
          >
            <Plus aria-hidden="true" /> {t.register.addLevel}
          </Button>
        </fieldset>

        <h2 className="mt-2 text-lg font-semibold">{t.register.aboutYou}</h2>
        <TextField
          id="founderName"
          label={t.register.founderName}
          autoComplete="name"
          maxLength={MAX.name}
          required
          value={values.founderName}
          onChange={set('founderName')}
          error={problems?.fields.founderName}
        />
        <TextField
          id="founderEmail"
          label={t.register.founderEmail}
          type="email"
          autoComplete="email"
          maxLength={MAX.email}
          required
          value={values.founderEmail}
          onChange={set('founderEmail')}
          hint={t.register.founderEmailHint}
          error={problems?.fields.founderEmail}
        />
        <TextField
          id="founderPhone"
          label={t.register.founderPhone}
          type="tel"
          autoComplete="tel"
          maxLength={MAX.phone}
          required
          value={values.founderPhone}
          onChange={set('founderPhone')}
          error={problems?.fields.founderPhone}
        />

        <PolicyConsent
          id="consent"
          checked={consent}
          onChange={setConsent}
          error={problems?.fields.consent}
          purpose={t.register.consentPurpose}
        />
        <Button type="submit" size="lg" className="h-11" disabled={register.isPending}>
          {register.isPending ? t.register.submitting : t.register.submit}
        </Button>
        <p className="text-sm">
          {t.register.alreadyRegistered}{' '}
          <Link to="/login" className="text-primary underline underline-offset-4">
            {t.register.signIn}
          </Link>
        </p>
      </form>
    </section>
  );
}
