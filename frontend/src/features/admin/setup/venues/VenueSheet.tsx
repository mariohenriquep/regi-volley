import { useState } from 'react';
import { TextField } from '@/components/form/TextField';
import { FormSheet } from '../FormSheet';
import { wholeNumber, wholeNumberHint } from '../numbers';
import { useFormProblems } from '../useFormProblems';
import { MAX_COURTS, MAX_VENUE_ADDRESS, MAX_VENUE_NAME, MIN_COURTS, type Venue } from './model';
import { useSaveVenue } from './useVenueMutations';
import { t } from '@/i18n';

/** Read when rendering, so the error summary follows the active language. */
const labels = () => ({
  'venue-name': t.venues.name,
  'venue-address': t.venues.address,
  'venue-courts': t.venues.courtsLabel,
});
// A 400 names the request property, a 422 the rule's label ("venue name"): both meet in one normalised key.
const FIELD_MAP = {
  name: 'venue-name',
  venuename: 'venue-name',
  address: 'venue-address',
  venueaddress: 'venue-address',
  courts: 'venue-courts',
};

/** Creates a venue or edits one (US-02): name, address and number of courts. Every other rule is the API's. */
export function VenueSheet({
  venue,
  onSaved,
  onClose,
  onCloseAutoFocus,
}: {
  /** `null` to add a venue. */
  venue: Venue | null;
  onSaved: (name: string) => void;
  onClose: () => void;
  onCloseAutoFocus: (event: Event) => void;
}) {
  const save = useSaveVenue();
  const [name, setName] = useState(venue?.name ?? '');
  const [address, setAddress] = useState(venue?.address ?? '');
  const [courts, setCourts] = useState(venue ? String(venue.courts) : '');
  const { problems, fail, clear } = useFormProblems(save.error, FIELD_MAP);

  const submit = () => {
    const missing: Record<string, string> = {};
    if (!name.trim()) missing['venue-name'] = t.venues.enterName;
    if (!address.trim()) missing['venue-address'] = t.venues.enterAddress;
    const count = wholeNumber(courts, MIN_COURTS, MAX_COURTS);
    if (count === null) {
      missing['venue-courts'] = courts.trim()
        ? wholeNumberHint(MIN_COURTS, MAX_COURTS)
        : t.venues.enterCourts;
    }
    if (Object.keys(missing).length > 0 || count === null) {
      fail(missing);
      return;
    }
    clear();
    save.mutate(
      { id: venue?.id ?? null, name: name.trim(), address: address.trim(), courts: count },
      {
        onSuccess: () => {
          onSaved(name.trim());
        },
      },
    );
  };

  return (
    <FormSheet
      title={venue ? t.venues.editTitle(venue.name) : t.venues.addTitle}
      description={t.venues.body}
      submitLabel={venue ? t.venues.save : t.venues.add}
      pendingLabel={t.admin.saving}
      pending={save.isPending}
      problems={problems}
      labels={labels()}
      onSubmit={submit}
      onClose={onClose}
      onCloseAutoFocus={onCloseAutoFocus}
    >
      <TextField
        id="venue-name"
        label={t.venues.name}
        maxLength={MAX_VENUE_NAME}
        required
        value={name}
        error={problems?.fields['venue-name']}
        onChange={(event) => {
          setName(event.target.value);
        }}
      />
      <TextField
        id="venue-address"
        label={t.venues.address}
        autoComplete="off"
        maxLength={MAX_VENUE_ADDRESS}
        required
        value={address}
        error={problems?.fields['venue-address']}
        onChange={(event) => {
          setAddress(event.target.value);
        }}
      />
      <TextField
        id="venue-courts"
        label={t.venues.courtsLabel}
        type="number"
        inputMode="numeric"
        min={MIN_COURTS}
        max={MAX_COURTS}
        required
        value={courts}
        error={problems?.fields['venue-courts']}
        onChange={(event) => {
          setCourts(event.target.value);
        }}
      />
    </FormSheet>
  );
}
