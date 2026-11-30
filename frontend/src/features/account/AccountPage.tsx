import { useMutation } from '@tanstack/react-query';
import { type SubmitEvent, useId, useState } from 'react';
import { useAuth } from '@/auth/context';
import { ErrorAlert } from '@/components/ErrorAlert';
import { QueryState } from '@/components/QueryState';
import { ErrorSummary } from '@/components/form/ErrorSummary';
import { type FormProblems, fromApiError, fromClient } from '@/components/form/problems';
import { TextField } from '@/components/form/TextField';
import { Button } from '@/components/ui/button';
import { usePageTitle } from '@/lib/usePageTitle';
import { type Profile, useDataExport, useProfile, useSaveProfile } from './useProfile';
import { t } from '@/i18n';

/** Labels are read when rendering, so they follow the active language. */
const detailLabels = () => ({ name: t.account.name, phone: t.account.phone });
const DETAIL_FIELDS = { name: 'name', phone: 'phone' };
const passwordLabels = () => ({
  currentPassword: t.account.currentPassword,
  newPassword: t.account.newPassword,
  confirm: t.account.confirmPassword,
});
const PASSWORD_FIELDS = { currentpassword: 'currentPassword', newpassword: 'newPassword' };
/** The API's request limits (`maxLength`); its own rules decide the rest. */
const MAX_NAME = 100;
const MAX_PHONE = 30;
const MAX_PASSWORD = 1000;

function Notice({ text }: { text: string | null }) {
  // Always in the page, so a screen reader announces the text when it appears.
  return (
    <p role="status" className="text-sm font-medium empty:hidden">
      {text}
    </p>
  );
}

function DetailsForm({ profile }: { profile: Profile }) {
  const headingId = useId();
  const [name, setName] = useState(profile.name);
  const [phone, setPhone] = useState(profile.phone);
  const [problems, setProblems] = useState<FormProblems | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const save = useSaveProfile();

  const onSubmit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    setNotice(null);
    const missing: Record<string, string> = {};
    if (!name.trim()) missing.name = t.account.enterName;
    if (!phone.trim()) missing.phone = t.account.enterPhone;
    if (Object.keys(missing).length > 0) {
      setProblems(fromClient(missing));
      return;
    }
    setProblems(null);
    save.mutate(
      { name: name.trim(), phone: phone.trim() },
      {
        onSuccess: (saved) => {
          setName(saved.name ?? name);
          setPhone(saved.phone ?? phone);
          setNotice(t.account.detailsSaved);
        },
        onError: (error) => {
          setProblems(fromApiError(error, DETAIL_FIELDS));
        },
      },
    );
  };

  return (
    <section aria-labelledby={headingId} className="grid gap-4">
      <h2 id={headingId} className="text-lg font-semibold">
        {t.account.details}
      </h2>
      <form className="grid gap-4" method="post" onSubmit={onSubmit} noValidate>
        <ErrorSummary problems={problems} labels={detailLabels()} />
        <TextField
          id="name"
          label={t.account.name}
          autoComplete="name"
          maxLength={MAX_NAME}
          required
          value={name}
          onChange={(event) => {
            setName(event.target.value);
          }}
          error={problems?.fields.name}
        />
        <TextField
          id="phone"
          label={t.account.phone}
          type="tel"
          autoComplete="tel"
          inputMode="tel"
          maxLength={MAX_PHONE}
          required
          value={phone}
          onChange={(event) => {
            setPhone(event.target.value);
          }}
          error={problems?.fields.phone}
        />
        <div className="grid gap-1 text-sm">
          <span className="font-medium">{t.account.email}</span>
          <span>{profile.email}</span>
          <span className="text-muted-foreground">{t.account.emailHint}</span>
        </div>
        <Notice text={notice} />
        <Button type="submit" size="lg" className="h-11" disabled={save.isPending}>
          {save.isPending ? t.account.saving : t.account.saveDetails}
        </Button>
      </form>
    </section>
  );
}

function PasswordForm() {
  const headingId = useId();
  const { changePassword } = useAuth();
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [problems, setProblems] = useState<FormProblems | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const change = useMutation({
    mutationFn: () => changePassword(current, next),
    onSuccess: () => {
      setCurrent('');
      setNext('');
      setConfirm('');
      setNotice(t.account.passwordChanged);
    },
    onError: (error) => {
      setProblems(fromApiError(error, PASSWORD_FIELDS));
    },
  });

  const onSubmit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    setNotice(null);
    if (!current) {
      setProblems(fromClient({ currentPassword: t.account.enterCurrentPassword }));
    } else if (!next) {
      setProblems(fromClient({ newPassword: t.account.enterNewPassword }));
    } else if (next !== confirm) {
      setProblems(fromClient({ confirm: t.account.passwordsDiffer }));
    } else {
      setProblems(null);
      change.mutate();
    }
  };

  return (
    <section aria-labelledby={headingId} className="grid gap-4">
      <h2 id={headingId} className="text-lg font-semibold">
        {t.account.password}
      </h2>
      <form className="grid gap-4" method="post" onSubmit={onSubmit} noValidate>
        <ErrorSummary problems={problems} labels={passwordLabels()} />
        <TextField
          id="currentPassword"
          label={t.account.currentPassword}
          type="password"
          autoComplete="current-password"
          maxLength={MAX_PASSWORD}
          required
          value={current}
          onChange={(event) => {
            setCurrent(event.target.value);
          }}
          error={problems?.fields.currentPassword}
        />
        <TextField
          id="newPassword"
          label={t.account.newPassword}
          type="password"
          autoComplete="new-password"
          maxLength={MAX_PASSWORD}
          required
          hint={t.account.passwordHint}
          value={next}
          onChange={(event) => {
            setNext(event.target.value);
          }}
          error={problems?.fields.newPassword}
        />
        <TextField
          id="confirm"
          label={t.account.confirmPassword}
          type="password"
          autoComplete="new-password"
          maxLength={MAX_PASSWORD}
          required
          value={confirm}
          onChange={(event) => {
            setConfirm(event.target.value);
          }}
          error={problems?.fields.confirm}
        />
        <Notice text={notice} />
        <Button type="submit" size="lg" className="h-11" disabled={change.isPending}>
          {change.isPending ? t.account.changing : t.account.changePassword}
        </Button>
      </form>
    </section>
  );
}

function DataSection() {
  const headingId = useId();
  const download = useDataExport();
  return (
    <section aria-labelledby={headingId} className="grid gap-3">
      <h2 id={headingId} className="text-lg font-semibold">
        {t.account.yourData}
      </h2>
      <p className="text-sm text-muted-foreground">{t.account.yourDataBody}</p>
      {download.error && <ErrorAlert error={download.error} />}
      <Button
        variant="outline"
        className="h-11"
        disabled={download.isPending}
        onClick={() => {
          download.mutate();
        }}
      >
        {download.isPending ? t.account.preparing : t.account.downloadData}
      </Button>
    </section>
  );
}

/**
 * My account: the member corrects their own name and phone (RGPD rectification) and changes their password with the
 * current one as proof, and downloads a copy of their data (RGPD access). The email is shown but not editable here: it is the
 * sign-in identity.
 */
export function AccountPage() {
  usePageTitle(t.account.title);
  const profile = useProfile();
  return (
    <div className="grid gap-8">
      <h1 className="text-2xl font-semibold">{t.account.title}</h1>
      <QueryState query={profile} loadingLabel={t.account.loading}>
        {(data) => <DetailsForm profile={data} />}
      </QueryState>
      <PasswordForm />
      <DataSection />
    </div>
  );
}
