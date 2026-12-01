import { useId } from 'react';
import { Link, useParams } from 'react-router';
import { ApiError } from '@/api/errors';
import { ErrorAlert } from '@/components/ErrorAlert';
import { Loading } from '@/components/Loading';
import { buttonVariants } from '@/components/ui/button';
import { usePageTitle } from '@/lib/usePageTitle';
import { EventCard } from '@/features/events/EventCard';
import { usePublicEvents } from '@/features/events/usePublicEvents';
import { AssociationNotFound } from './AssociationNotFound';
import { slotText } from './schedule';
import { usePublicAssociation } from './usePublicAssociation';
import { t } from '@/i18n';

/** Only a plain address becomes a mailto: link; anything with a query or header separator is shown as text. */
const PLAIN_EMAIL = /^[^\s@?&#%,;<>]+@[^\s@?&#%,;<>]+$/;

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  const id = useId();
  return (
    <section aria-labelledby={id} className="grid gap-2">
      <h2 id={id} className="text-lg font-semibold">
        {title}
      </h2>
      {children}
    </section>
  );
}

/** The association's upcoming events (US-25); quiet while loading, and left out if they cannot be read. */
function AssociationEvents({ shortName }: { shortName: string }) {
  const events = usePublicEvents({ association: shortName });
  if (!events.isSuccess) return null;
  return (
    <Section title={t.association.events}>
      {events.data.length === 0 ? (
        <p>{t.association.noEvents}</p>
      ) : (
        <ul aria-label={t.association.upcomingEvents} className="grid gap-3">
          {events.data.map((event) => (
            <li key={event.id}>
              <EventCard event={event} showOrganiser={false} />
            </li>
          ))}
        </ul>
      )}
      <Link to="/events" className="w-fit text-sm text-primary underline underline-offset-4">
        {t.association.allEvents}
      </Link>
    </Section>
  );
}

/** The association's public page (US-24): everything a visitor needs to decide to try a session. */
export function PublicAssociationPage() {
  const { shortName = '' } = useParams();
  const association = usePublicAssociation(shortName);
  usePageTitle(association.data?.name ?? t.association.pageTitle);

  if (association.isPending) return <Loading />;
  if (association.error instanceof ApiError && association.error.status === 404) {
    return <AssociationNotFound />;
  }
  if (association.error) return <ErrorAlert error={association.error} />;

  const { name, locality, contactEmail, levels = [], groups = [], venues = [] } = association.data;
  return (
    <article className="grid gap-6">
      <header className="grid gap-1">
        <h1 className="text-2xl font-semibold">{name}</h1>
        <p className="text-muted-foreground">{locality}</p>
        {contactEmail &&
          (PLAIN_EMAIL.test(contactEmail) ? (
            <a
              href={`mailto:${contactEmail}`}
              className="w-fit text-primary underline underline-offset-4"
            >
              {contactEmail}
            </a>
          ) : (
            <p>{contactEmail}</p>
          ))}
      </header>

      <Link
        to={`/a/${encodeURIComponent(shortName)}/join`}
        className={buttonVariants({ size: 'lg', className: 'h-11' })}
      >
        {t.association.tryIt}
      </Link>

      <Section title={t.association.levels}>
        <p className="text-sm text-muted-foreground">{t.association.lowestFirst}</p>
        <ul className="list-inside list-disc">
          {levels.map((level) => (
            <li key={level}>{level}</li>
          ))}
        </ul>
      </Section>

      <Section title={t.association.groups}>
        {groups.length === 0 && <p>{t.association.noGroups}</p>}
        {groups.map((group) => (
          <div key={group.name} className="grid gap-1 rounded-lg border p-3">
            <h3 className="font-medium">{group.name}</h3>
            <ul>
              {(group.schedule ?? []).map((slot) => (
                <li key={`${slot.dayOfWeek ?? ''}${slot.startTime ?? ''}`}>{slotText(slot)}</li>
              ))}
            </ul>
            <p className="text-sm text-muted-foreground">
              {group.venue && t.association.venue(group.venue)}
              {(group.levels ?? []).length > 0 &&
                t.association.groupLevels((group.levels ?? []).join(', '))}
            </p>
          </div>
        ))}
        {groups.length > 0 && (
          <p className="text-sm text-muted-foreground">{t.events.lisbonTime}</p>
        )}
      </Section>

      <AssociationEvents shortName={shortName} />

      <Section title={t.association.venues}>
        {venues.length === 0 && <p>{t.association.noVenues}</p>}
        {venues.map((venue) => (
          <div key={`${venue.name ?? ''}${venue.address ?? ''}`} className="grid gap-1">
            <h3 className="font-medium">{venue.name}</h3>
            <p>{venue.address}</p>
            {venue.courts !== undefined && (
              <p className="text-sm text-muted-foreground">{t.association.courts(venue.courts)}</p>
            )}
          </div>
        ))}
      </Section>
    </article>
  );
}
