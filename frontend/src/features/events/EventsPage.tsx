import { useSearchParams } from 'react-router';
import { SelectField } from '@/components/form/SelectField';
import { TextField } from '@/components/form/TextField';
import { QueryState } from '@/components/QueryState';
import { usePageTitle } from '@/lib/usePageTitle';
import { EventCard } from './EventCard';
import { DISTRICTS, isDistrict } from './model';
import { usePublicEvents } from './usePublicEvents';
import { t } from '@/i18n';

const DAY = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Volleyball events of every association (US-26): tournaments and social gatherings, by district and day. Open to anyone; the
 * filters live in the address (`?district=&from=&to=`), so a search can be shared. Without days the list runs from today for
 * 90 days.
 */
export function EventsPage() {
  usePageTitle(t.events.title);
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
      <h1 className="text-2xl font-semibold">{t.events.title}</h1>
      <p className="text-muted-foreground">{t.events.intro}</p>
      <form
        role="search"
        aria-label={t.events.find}
        className="grid gap-3 sm:grid-cols-3"
        onSubmit={(event) => {
          event.preventDefault();
        }}
      >
        <SelectField
          id="events-district"
          label={t.events.district}
          value={isDistrict(district) ? district : ''}
          onChange={(event) => {
            change('district', event.target.value);
          }}
        >
          <option value="">{t.events.anywhere}</option>
          {DISTRICTS.map(({ code, name }) => (
            <option key={code} value={code}>
              {name}
            </option>
          ))}
        </SelectField>
        <TextField
          id="events-from"
          label={t.events.from}
          type="date"
          value={from}
          onChange={(event) => {
            change('from', event.target.value);
          }}
        />
        <TextField
          id="events-to"
          label={t.events.to}
          type="date"
          value={to}
          onChange={(event) => {
            change('to', event.target.value);
          }}
        />
      </form>

      <QueryState query={events} loadingLabel={t.events.loading}>
        {(rows) =>
          rows.length === 0 ? (
            <div className="grid justify-items-center gap-2 py-8 text-center">
              <p className="font-medium">{t.events.none}</p>
              <p className="text-sm text-muted-foreground">{t.events.noneHint}</p>
            </div>
          ) : (
            <>
              <ul aria-label={t.events.list} className="grid gap-3">
                {rows.map((event) => (
                  <li key={event.id}>
                    <EventCard event={event} />
                  </li>
                ))}
              </ul>
              <p className="text-sm text-muted-foreground">{t.events.lisbonTime}</p>
            </>
          )
        }
      </QueryState>
    </section>
  );
}
