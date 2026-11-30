import { useState } from 'react';
import type { components } from '@/api/schema.gen';
import { SelectField } from '@/components/form/SelectField';
import { TextField } from '@/components/form/TextField';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { DISTRICTS, type EventView, isDistrict } from '@/features/events/model';
import { formatTime, lisbonDay } from '@/lib/lisbon';
import { FormSheet } from '../setup/FormSheet';
import { useFormProblems } from '../setup/useFormProblems';
import { useSaveEvent } from './useEvents';

type Schemas = components['schemas'];
type Via = 'link' | 'email';

const LABELS: Record<string, string> = {
  'event-title': 'Title',
  'event-date': 'Date',
  'event-start': 'Start time',
  'event-end': 'End time',
  'event-location': 'Place',
  'event-district': 'District',
  'event-description': 'Description',
  'event-registration': 'How to sign up',
  'event-link': 'Sign-up link',
  'event-email': 'Sign-up email',
};
const FIELD_MAP = {
  title: 'event-title',
  date: 'event-date',
  starttime: 'event-start',
  endtime: 'event-end',
  location: 'event-location',
  district: 'event-district',
  description: 'event-description',
  registration: 'event-registration',
  registrationlink: 'event-link',
  registrationemail: 'event-email',
};

const MAX = { title: 120, location: 200, description: 2000, link: 500, email: 254 } as const;
const DAY = /^\d{4}-\d{2}-\d{2}$/;
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

/**
 * Publishes an event or edits one (US-25): title, the Lisbon day and times (an end before the start is the next day), place,
 * district, description, and how people sign up: a link to a form or an email address. It is listed publicly at once.
 */
export function EventSheet({
  event,
  onSaved,
  onClose,
  onCloseAutoFocus,
}: {
  /** `null` to publish a new one. */
  event: EventView | null;
  onSaved: (title: string) => void;
  onClose: () => void;
  onCloseAutoFocus: (event: Event) => void;
}) {
  const save = useSaveEvent();
  const [title, setTitle] = useState(event?.title ?? '');
  const [date, setDate] = useState(event ? lisbonDay(event.startsAt) : '');
  const [start, setStart] = useState(event ? formatTime(event.startsAt) : '');
  const [end, setEnd] = useState(event ? formatTime(event.endsAt) : '');
  const [location, setLocation] = useState(event?.location ?? '');
  const [district, setDistrict] = useState(
    event && isDistrict(event.district) ? event.district : '',
  );
  const [description, setDescription] = useState(event?.description ?? '');
  const [via, setVia] = useState<Via>(event?.registrationEmail ? 'email' : 'link');
  const [link, setLink] = useState(event?.registrationLink ?? '');
  const [email, setEmail] = useState(event?.registrationEmail ?? '');
  const { problems, fail, clear } = useFormProblems(save.error, FIELD_MAP);

  const submit = () => {
    const missing: Record<string, string> = {};
    if (!title.trim()) missing['event-title'] = 'Enter the title';
    if (!DAY.test(date)) missing['event-date'] = 'Enter the date';
    if (!TIME.test(start)) missing['event-start'] = 'Enter the start time';
    if (!TIME.test(end)) missing['event-end'] = 'Enter the end time';
    if (!location.trim()) missing['event-location'] = 'Enter the place';
    if (!district) missing['event-district'] = 'Choose the district';
    if (via === 'link' && !link.trim()) missing['event-link'] = 'Enter the sign-up link';
    if (via === 'email' && !email.trim()) missing['event-email'] = 'Enter the sign-up email';
    if (Object.keys(missing).length > 0) {
      fail(missing);
      return;
    }
    clear();
    const body: Schemas['EventRequest'] = {
      title: title.trim(),
      date,
      startTime: start,
      endTime: end,
      location: location.trim(),
      district,
      ...(description.trim() ? { description: description.trim() } : {}),
      ...(via === 'link' ? { registrationLink: link.trim() } : { registrationEmail: email.trim() }),
    };
    save.mutate(
      { id: event?.id ?? null, body },
      {
        onSuccess: () => {
          onSaved(body.title);
        },
      },
    );
  };

  const descriptionError = problems?.fields['event-description'];
  const registrationError = problems?.fields['event-registration'];

  return (
    <FormSheet
      title={event ? `Edit ${event.title}` : 'Publish an event'}
      description="Events are listed publicly at once, with your association's name. Times are Lisbon time."
      submitLabel={event ? 'Save event' : 'Publish event'}
      pendingLabel="Saving…"
      pending={save.isPending}
      problems={problems}
      labels={LABELS}
      onSubmit={submit}
      onClose={onClose}
      onCloseAutoFocus={onCloseAutoFocus}
    >
      <TextField
        id="event-title"
        label="Title"
        hint="For example: Christmas tournament, end-of-season dinner."
        maxLength={MAX.title}
        required
        value={title}
        error={problems?.fields['event-title']}
        onChange={(change) => {
          setTitle(change.target.value);
        }}
      />
      <TextField
        id="event-date"
        label="Date"
        type="date"
        required
        value={date}
        error={problems?.fields['event-date']}
        onChange={(change) => {
          setDate(change.target.value);
        }}
      />
      <div className="grid grid-cols-2 gap-3">
        <TextField
          id="event-start"
          label="Start time"
          type="time"
          required
          value={start}
          error={problems?.fields['event-start']}
          onChange={(change) => {
            setStart(change.target.value);
          }}
        />
        <TextField
          id="event-end"
          label="End time"
          hint="Before the start means the next day."
          type="time"
          required
          value={end}
          error={problems?.fields['event-end']}
          onChange={(change) => {
            setEnd(change.target.value);
          }}
        />
      </div>
      <TextField
        id="event-location"
        label="Place"
        hint="The venue and its address."
        maxLength={MAX.location}
        required
        value={location}
        error={problems?.fields['event-location']}
        onChange={(change) => {
          setLocation(change.target.value);
        }}
      />
      <SelectField
        id="event-district"
        label="District"
        hint="Visitors look for events by district."
        value={district}
        error={problems?.fields['event-district']}
        onChange={(change) => {
          setDistrict(change.target.value);
        }}
      >
        <option value="">Choose a district</option>
        {DISTRICTS.map(({ code, name }) => (
          <option key={code} value={code}>
            {name}
          </option>
        ))}
      </SelectField>
      <div className="grid gap-2">
        <Label htmlFor="event-description">Description (optional)</Label>
        <Textarea
          id="event-description"
          rows={4}
          maxLength={MAX.description}
          value={description}
          aria-invalid={descriptionError ? true : undefined}
          aria-describedby={descriptionError ? 'event-description-error' : undefined}
          onChange={(change) => {
            setDescription(change.target.value);
          }}
        />
        {descriptionError && (
          <p id="event-description-error" className="text-sm text-destructive">
            {descriptionError}
          </p>
        )}
      </div>
      <fieldset
        id="event-registration"
        tabIndex={-1}
        className="grid gap-3"
        aria-describedby={registrationError ? 'event-registration-error' : undefined}
      >
        <legend className="mb-2 text-sm font-medium">How to sign up</legend>
        <div className="flex flex-wrap gap-4">
          {(
            [
              ['link', 'With a link'],
              ['email', 'By email'],
            ] as const
          ).map(([value, text]) => (
            <label key={value} className="flex items-center gap-2 text-base md:text-sm">
              <input
                type="radio"
                name="event-via"
                className="size-5 accent-primary"
                checked={via === value}
                onChange={() => {
                  setVia(value);
                }}
              />
              {text}
            </label>
          ))}
        </div>
        {registrationError && (
          <p id="event-registration-error" className="text-sm text-destructive">
            {registrationError}
          </p>
        )}
        {via === 'link' ? (
          <TextField
            id="event-link"
            label="Sign-up link"
            hint="A web address starting with https://, such as an online form."
            type="url"
            inputMode="url"
            maxLength={MAX.link}
            value={link}
            error={problems?.fields['event-link']}
            onChange={(change) => {
              setLink(change.target.value);
            }}
          />
        ) : (
          <TextField
            id="event-email"
            label="Sign-up email"
            hint="People write to this address to sign up. It is shown publicly."
            type="email"
            inputMode="email"
            maxLength={MAX.email}
            value={email}
            error={problems?.fields['event-email']}
            onChange={(change) => {
              setEmail(change.target.value);
            }}
          />
        )}
      </fieldset>
    </FormSheet>
  );
}
