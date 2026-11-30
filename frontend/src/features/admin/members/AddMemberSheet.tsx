import { useState } from 'react';
import { SelectField } from '@/components/form/SelectField';
import { TextField } from '@/components/form/TextField';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { FormSheet } from '../setup/FormSheet';
import { useFormProblems } from '../setup/useFormProblems';
import { useAddMember } from './useMemberMutations';
import { useLevels } from './useMembers';

const LABELS = {
  'add-name': 'Name',
  'add-email': 'Email',
  'add-phone': 'Phone',
  'add-level': 'Level',
};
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
    if (!name.trim()) missing['add-name'] = 'Enter the name';
    if (!email.trim()) missing['add-email'] = 'Enter the email address';
    if (!phone.trim()) missing['add-phone'] = 'Enter the phone number';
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
      title="Add a member"
      description="They can sign in once they open the activation link we email them and accept the privacy policy."
      submitLabel="Add member"
      pendingLabel="Adding…"
      pending={add.isPending}
      problems={problems}
      labels={LABELS}
      onSubmit={submit}
      onClose={onClose}
      onCloseAutoFocus={onCloseAutoFocus}
    >
      <TextField
        id="add-name"
        label="Name"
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
        label="Email"
        type="email"
        autoComplete="off"
        required
        maxLength={MAX.email}
        hint="The activation link goes here. It is also how they sign in."
        value={email}
        error={problems?.fields['add-email']}
        onChange={(event) => {
          setEmail(event.target.value);
        }}
      />
      <TextField
        id="add-phone"
        label="Phone"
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
        label="Level"
        value={levelId}
        disabled={levels.isPending}
        hint={
          levels.isPending
            ? 'Loading levels…'
            : 'New members start at the entry level unless you choose another.'
        }
        error={problems?.fields['add-level']}
        onChange={(event) => {
          setLevelId(event.target.value);
        }}
      >
        <option value="">Entry level</option>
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
          Also a coach (can be given training groups and take attendance)
        </Label>
      </div>
    </FormSheet>
  );
}
