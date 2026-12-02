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
import { t } from '@/i18n';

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
    <SetupScreen title={t.eventsAdmin.title} forbidden={isForbidden(events.error)}>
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
          {t.eventsAdmin.publish}
        </Button>
        <Link to="/events" className="text-sm text-primary underline underline-offset-4">
          {t.eventsAdmin.publicList}
        </Link>
      </div>

      <QueryState query={events} loadingLabel={t.eventsAdmin.loading}>
        {(rows) => {
          const upcoming = rows.filter((event) => Date.parse(event.endsAt) > now);
          const past = rows.filter((event) => Date.parse(event.endsAt) <= now).reverse();
          if (rows.length === 0) {
            return (
              <div className="grid justify-items-center gap-2 py-8 text-center">
                <p className="font-medium">{t.eventsAdmin.none}</p>
                <p className="text-sm text-muted-foreground">{t.eventsAdmin.noneHint}</p>
              </div>
            );
          }
          return (
            <>
              <section aria-labelledby="upcoming-events" className="grid gap-3">
                <h2 id="upcoming-events" className="text-lg font-semibold">
                  {t.eventsAdmin.upcoming}
                </h2>
                {upcoming.length === 0 && (
                  <p className="text-sm text-muted-foreground">{t.eventsAdmin.nothingUpcoming}</p>
                )}
                <ul aria-label={t.eventsAdmin.upcomingList} className="grid gap-3">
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
                                {t.eventsAdmin.edit} <span className="sr-only">{event.title}</span>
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
                                {t.eventsAdmin.cancel}{' '}
                                <span className="sr-only">{event.title}</span>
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
                    {t.eventsAdmin.past}
                  </h2>
                  <ul aria-label={t.eventsAdmin.pastList} className="grid gap-3">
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
                text: created ? t.eventsAdmin.published(title) : t.eventsAdmin.saved(title),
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
        title={t.eventsAdmin.cancelTitle(cancelling?.title)}
        description={t.eventsAdmin.cancelBody}
        confirmLabel={t.eventsAdmin.cancel}
        cancelLabel={t.eventsAdmin.keep}
        pendingLabel={t.eventsAdmin.cancelling}
        destructive
        pending={cancel.isPending}
        error={cancel.error}
        onConfirm={() => {
          if (!cancelling) return;
          cancel.mutate(cancelling.id, {
            onSuccess: () => {
              setCancelling(null);
              notice.announce({ text: t.eventsAdmin.cancelled(cancelling.title) });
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
