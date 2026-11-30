import { useSearchParams } from 'react-router';
import { SelectField } from '@/components/form/SelectField';
import { TextField } from '@/components/form/TextField';
import { QueryState } from '@/components/QueryState';
import { usePageTitle } from '@/lib/usePageTitle';
import { EventCard } from './EventCard';
import { DISTRICTS, isDistrict } from './model';
import { usePublicEvents } from './usePublicEvents';

const DAY = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Volleyball events of every association (US-26): tournaments and social gatherings, by district and day. Open to anyone; the
 * filters live in the address (`?district=&from=&to=`), so a search can be shared. Without days the list runs from today for
 * 90 days.
 */
export function EventsPage() {
  usePageTitle('Events');
  const [params, setParams] = useSearchParams();
  const district = params.get('district') ?? '';
  const from = params.get('from') ?? '';
  const to = params.get('to') ?? '';
  const events = usePublicEvents({
    district: isDistrict(district) ? district : undefined,
    from: DAY.test(from) ? from : undefined,
    to: DAY.test(to) ? to : undefined,
  });

  const change = (key: string, value: string) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next, { replace: true });
  };

  return (
    <section className="grid gap-4">
      <h1 className="text-2xl font-semibold">Events</h1>
      <p className="text-muted-foreground">
        Tournaments and get-togethers of volleyball associations. Sign up with the organiser.
      </p>
      <form
        role="search"
        aria-label="Find events"
        className="grid gap-3 sm:grid-cols-3"
        onSubmit={(event) => {
          event.preventDefault();
        }}
      >
        <SelectField
          id="events-district"
          label="District"
          value={isDistrict(district) ? district : ''}
          onChange={(event) => {
            change('district', event.target.value);
          }}
        >
          <option value="">Anywhere</option>
          {DISTRICTS.map(({ code, name }) => (
            <option key={code} value={code}>
              {name}
            </option>
          ))}
        </SelectField>
        <TextField
          id="events-from"
          label="From"
          type="date"
          value={from}
          onChange={(event) => {
            change('from', event.target.value);
          }}
        />
        <TextField
          id="events-to"
          label="To"
          type="date"
          value={to}
          onChange={(event) => {
            change('to', event.target.value);
          }}
        />
      </form>

      <QueryState query={events} loadingLabel="Loading events">
        {(rows) =>
          rows.length === 0 ? (
            <div className="grid justify-items-center gap-2 py-8 text-center">
              <p className="font-medium">No events found</p>
              <p className="text-sm text-muted-foreground">Try another district or other days.</p>
            </div>
          ) : (
            <>
              <ul aria-label="Events" className="grid gap-3">
                {rows.map((event) => (
                  <li key={event.id}>
                    <EventCard event={event} />
                  </li>
                ))}
              </ul>
              <p className="text-sm text-muted-foreground">Times are Lisbon time.</p>
            </>
          )
        }
      </QueryState>
    </section>
  );
}
