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

const DETAIL_LABELS = { name: 'Name', phone: 'Phone' };
const DETAIL_FIELDS = { name: 'name', phone: 'phone' };
const PASSWORD_LABELS = {
  currentPassword: 'Current password',
  newPassword: 'New password',
  confirm: 'Confirm new password',
};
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
    if (!name.trim()) missing.name = 'Enter your name';
    if (!phone.trim()) missing.phone = 'Enter your phone number';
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
          setNotice('Your details were saved.');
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
        Details
      </h2>
      <form className="grid gap-4" method="post" onSubmit={onSubmit} noValidate>
        <ErrorSummary problems={problems} labels={DETAIL_LABELS} />
        <TextField
          id="name"
          label="Name"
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
          label="Phone"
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
          <span className="font-medium">Email</span>
          <span>{profile.email}</span>
          <span className="text-muted-foreground">
            You sign in with this address. Ask your association to change it.
          </span>
        </div>
        <Notice text={notice} />
        <Button type="submit" size="lg" className="h-11" disabled={save.isPending}>
          {save.isPending ? 'Saving…' : 'Save details'}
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
      setNotice('Your password was changed. Other devices were signed out.');
    },
    onError: (error) => {
      setProblems(fromApiError(error, PASSWORD_FIELDS));
    },
  });

  const onSubmit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    setNotice(null);
    if (!current) {
      setProblems(fromClient({ currentPassword: 'Enter your current password' }));
    } else if (!next) {
      setProblems(fromClient({ newPassword: 'Enter a new password' }));
    } else if (next !== confirm) {
      setProblems(fromClient({ confirm: 'The passwords do not match' }));
    } else {
      setProblems(null);
      change.mutate();
    }
  };

  return (
    <section aria-labelledby={headingId} className="grid gap-4">
      <h2 id={headingId} className="text-lg font-semibold">
        Password
      </h2>
      <form className="grid gap-4" method="post" onSubmit={onSubmit} noValidate>
        <ErrorSummary problems={problems} labels={PASSWORD_LABELS} />
        <TextField
          id="currentPassword"
          label="Current password"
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
          label="New password"
          type="password"
          autoComplete="new-password"
          maxLength={MAX_PASSWORD}
          required
          hint="10 to 128 characters. A phrase you do not use anywhere else works well."
          value={next}
          onChange={(event) => {
            setNext(event.target.value);
          }}
          error={problems?.fields.newPassword}
        />
        <TextField
          id="confirm"
          label="Confirm new password"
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
          {change.isPending ? 'Changing…' : 'Change password'}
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
        Your data
      </h2>
      <p className="text-sm text-muted-foreground">
        A copy of everything your association holds about you: details, level, plans, payments and
        bookings. To have your data erased, ask your association.
      </p>
      {download.error && <ErrorAlert error={download.error} />}
      <Button
        variant="outline"
        className="h-11"
        disabled={download.isPending}
        onClick={() => {
          download.mutate();
        }}
      >
        {download.isPending ? 'Preparing…' : 'Download my data'}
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
  usePageTitle('My account');
  const profile = useProfile();
  return (
    <div className="grid gap-8">
      <h1 className="text-2xl font-semibold">My account</h1>
      <QueryState query={profile} loadingLabel="Loading your details">
        {(data) => <DetailsForm profile={data} />}
      </QueryState>
      <PasswordForm />
      <DataSection />
    </div>
  );
}
