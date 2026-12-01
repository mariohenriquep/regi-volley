import { useState } from 'react';
import { SelectField } from '@/components/form/SelectField';
import { TextField } from '@/components/form/TextField';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { FormSheet } from '../setup/FormSheet';
import { useFormProblems } from '../setup/useFormProblems';
import { useAddMember } from './useMemberMutations';
import { useLevels } from './useMembers';
import { t } from '@/i18n';

/** Read when rendering, so the error summary follows the active language. */
const labels = () => ({
  'add-name': t.addMember.name,
  'add-email': t.addMember.email,
  'add-phone': t.addMember.phone,
  'add-level': t.addMember.level,
});
const FIELD_MAP = {
  name: 'add-name',
  email: 'add-email',
  phone: 'add-phone',
  levelid: 'add-level',
  level: 'add-level',
};
/** The API's request limits (`maxLength` of `AddMemberRequest`). */
const MAX = { name: 100, email: 254, phone: 30 };

/**
 * Adds a person directly, without a join request (#41): for an association bringing its existing players over. They are active
 * at once and get an activation link by email; they accept the privacy policy themselves when they activate, never the
 * administrator for them. An address another member already uses is the API's refusal (409), shown in the error summary.
 */
export function AddMemberSheet({
  onAdded,
  onClose,
  onCloseAutoFocus,
}: {
  onAdded: (memberId: string, name: string) => void;
  onClose: () => void;
  onCloseAutoFocus: (event: Event) => void;
}) {
  const add = useAddMember();
  const levels = useLevels();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [levelId, setLevelId] = useState('');
  const [coach, setCoach] = useState(false);
  const { problems, fail, clear } = useFormProblems(add.error, FIELD_MAP);
  const options = levels.data ?? [];

  const submit = () => {
    const missing: Record<string, string> = {};
    if (!name.trim()) missing['add-name'] = t.addMember.enterName;
    if (!email.trim()) missing['add-email'] = t.addMember.enterEmail;
    if (!phone.trim()) missing['add-phone'] = t.addMember.enterPhone;
    if (Object.keys(missing).length > 0) {
      fail(missing);
      return;
    }
    clear();
    add.mutate(
      {
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim(),
        ...(levelId ? { levelId } : {}),
        coach,
      },
      {
        onSuccess: (memberId) => {
          onAdded(memberId, name.trim());
        },
      },
    );
  };

  return (
    <FormSheet
      title={t.addMember.title}
      description={t.addMember.body}
      submitLabel={t.addMember.submit}
      pendingLabel={t.addMember.adding}
      pending={add.isPending}
      problems={problems}
      labels={labels()}
      onSubmit={submit}
      onClose={onClose}
      onCloseAutoFocus={onCloseAutoFocus}
    >
      <TextField
        id="add-name"
        label={t.addMember.name}
        autoComplete="off"
        required
        maxLength={MAX.name}
        value={name}
        error={problems?.fields['add-name']}
        onChange={(event) => {
          setName(event.target.value);
        }}
      />
      <TextField
        id="add-email"
        label={t.addMember.email}
        type="email"
        autoComplete="off"
        required
        maxLength={MAX.email}
        hint={t.addMember.emailHint}
        value={email}
        error={problems?.fields['add-email']}
        onChange={(event) => {
          setEmail(event.target.value);
        }}
      />
      <TextField
        id="add-phone"
        label={t.addMember.phone}
        type="tel"
        autoComplete="off"
        required
        maxLength={MAX.phone}
        value={phone}
        error={problems?.fields['add-phone']}
        onChange={(event) => {
          setPhone(event.target.value);
        }}
      />
      <SelectField
        id="add-level"
        label={t.addMember.level}
        value={levelId}
        disabled={levels.isPending}
        hint={levels.isPending ? t.addMember.loadingLevels : t.addMember.levelHint}
        error={problems?.fields['add-level']}
        onChange={(event) => {
          setLevelId(event.target.value);
        }}
      >
        <option value="">{t.addMember.entryLevel}</option>
        {options
          .filter((level) => !level.isEntry)
          .map((level) => (
            <option key={level.id} value={level.id}>
              {level.name}
            </option>
          ))}
      </SelectField>
      <div className="flex items-start gap-3">
        <Checkbox
          id="add-coach"
          checked={coach}
          onCheckedChange={(next) => {
            setCoach(next === true);
          }}
          className="mt-0.5"
        />
        <Label htmlFor="add-coach" className="block text-sm leading-snug font-normal">
          {t.addMember.coach}
        </Label>
      </div>
    </FormSheet>
  );
}
