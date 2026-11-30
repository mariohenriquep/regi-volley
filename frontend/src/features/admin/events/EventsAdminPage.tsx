import { PlusIcon } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router';
import { QueryState } from '@/components/QueryState';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { EventCard } from '@/features/events/EventCard';
import type { EventView } from '@/features/events/model';
import { ConfirmDialog } from '../ConfirmDialog';
import { isForbidden } from '../forbidden';
import { SetupScreen } from '../setup/SetupScreen';
import { useAdminNotice } from '../useAdminNotice';
import { EventSheet } from './EventSheet';
import { useCancelEvent, useEvents } from './useEvents';

type Editing = { event: EventView | null };

/**
 * The association's public events (US-25): publish, edit and cancel. Upcoming ones first, then the ones that are over (which
 * can no longer change). A cancelled event stays in the public list, marked, until it would have ended.
 */
export function EventsAdminPage() {
  const events = useEvents();
  const notice = useAdminNotice();
  const [editing, setEditing] = useState<Editing | null>(null);
  const [cancelling, setCancelling] = useState<EventView | null>(null);
  const cancel = useCancelEvent();
  // When the screen opened: an event that ends while it is open moves to Past on the next visit.
  const [now] = useState(() => Date.now());

  return (
    <SetupScreen title="Events" forbidden={isForbidden(events.error)}>
      {notice.notice}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button
          className="h-11"
          onClick={(event) => {
            notice.remember(event.currentTarget);
            setEditing({ event: null });
          }}
        >
          <PlusIcon aria-hidden="true" />
          Publish event
        </Button>
        <Link to="/events" className="text-sm text-primary underline underline-offset-4">
          See the public list
        </Link>
      </div>

      <QueryState query={events} loadingLabel="Loading events">
        {(rows) => {
          const upcoming = rows.filter((event) => Date.parse(event.endsAt) > now);
          const past = rows.filter((event) => Date.parse(event.endsAt) <= now).reverse();
          if (rows.length === 0) {
            return (
              <div className="grid justify-items-center gap-2 py-8 text-center">
                <p className="font-medium">No events yet</p>
                <p className="text-sm text-muted-foreground">
                  Publish a tournament or a get-together. Anyone can find it in the public list of
                  events, by district and date.
                </p>
              </div>
            );
          }
          return (
            <>
              <section aria-labelledby="upcoming-events" className="grid gap-3">
                <h2 id="upcoming-events" className="text-lg font-semibold">
                  Upcoming
                </h2>
                {upcoming.length === 0 && (
                  <p className="text-sm text-muted-foreground">Nothing coming up.</p>
                )}
                <ul aria-label="Upcoming events" className="grid gap-3">
                  {upcoming.map((event) => (
                    <li key={event.id}>
                      <EventCard
                        event={event}
                        showOrganiser={false}
                        actions={
                          !event.cancelled && (
                            <div className="flex flex-wrap gap-2">
                              <Button
                                variant="outline"
                                className="h-11 px-4"
                                onClick={(click) => {
                                  notice.remember(click.currentTarget);
                                  setEditing({ event });
                                }}
                              >
                                Edit <span className="sr-only">{event.title}</span>
                              </Button>
                              <Button
                                variant="outline"
                                className="h-11 px-4"
                                onClick={(click) => {
                                  notice.remember(click.currentTarget);
                                  cancel.reset();
                                  setCancelling(event);
                                }}
                              >
                                Cancel event <span className="sr-only">{event.title}</span>
                              </Button>
                            </div>
                          )
                        }
                      />
                    </li>
                  ))}
                </ul>
              </section>
              {past.length > 0 && (
                <section aria-labelledby="past-events" className="grid gap-3">
                  <h2 id="past-events" className="text-lg font-semibold">
                    Past
                  </h2>
                  <ul aria-label="Past events" className="grid gap-3">
                    {past.map((event) => (
                      <li key={event.id}>
                        <EventCard event={event} showOrganiser={false} />
                      </li>
                    ))}
                  </ul>
                </section>
              )}
            </>
          );
        }}
      </QueryState>

      <Dialog
        open={editing !== null}
        onOpenChange={(open) => {
          if (!open) setEditing(null);
        }}
      >
        {editing && (
          <EventSheet
            key={editing.event?.id ?? 'new'}
            event={editing.event}
            onSaved={(title) => {
              const created = editing.event === null;
              setEditing(null);
              notice.announce({
                text: created ? `${title} was published.` : `${title} was saved.`,
              });
            }}
            onClose={() => {
              setEditing(null);
            }}
            onCloseAutoFocus={notice.onCloseAutoFocus}
          />
        )}
      </Dialog>

      <ConfirmDialog
        open={cancelling !== null}
        title={`Cancel ${cancelling?.title ?? 'the event'}?`}
        description="The event stays in the public list, marked as cancelled, until it would have ended, so nobody turns up. Tell the people who signed up yourself: sign-up happens outside the app. A cancelled event cannot be changed again."
        confirmLabel="Cancel event"
        cancelLabel="Keep event"
        pendingLabel="Cancelling…"
        destructive
        pending={cancel.isPending}
        error={cancel.error}
        onConfirm={() => {
          if (!cancelling) return;
          cancel.mutate(cancelling.id, {
            onSuccess: () => {
              setCancelling(null);
              notice.announce({ text: `${cancelling.title} was cancelled.` });
            },
          });
        }}
        onClose={() => {
          setCancelling(null);
          cancel.reset();
        }}
        onCloseAutoFocus={notice.onCloseAutoFocus}
      />
    </SetupScreen>
  );
}
