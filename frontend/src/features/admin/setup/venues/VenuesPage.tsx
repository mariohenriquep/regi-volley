import { PlusIcon } from 'lucide-react';
import { useId, useState } from 'react';
import { QueryState } from '@/components/QueryState';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { ConfirmDialog } from '../../ConfirmDialog';
import { isForbidden } from '../../forbidden';
import { useAdminNotice } from '../../useAdminNotice';
import { SetupScreen } from '../SetupScreen';
import type { Venue } from './model';
import { useDeleteVenue } from './useVenueMutations';
import { useVenues } from './useVenues';
import { VenueSheet } from './VenueSheet';
import { t } from '@/i18n';

type Editing = { venue: Venue | null };

/**
 * The association's venues (US-02): name, address and courts; add, edit and delete. A venue an active group uses cannot be
 * deleted: the list says so (`inUseByActiveGroup`) and disables the button with the reason, and the API still decides when
 * asked (its refusal is shown in the question).
 */
export function VenuesPage() {
  const venues = useVenues();
  const notice = useAdminNotice();
  const [editing, setEditing] = useState<Editing | null>(null);
  const [deleting, setDeleting] = useState<Venue | null>(null);
  const remove = useDeleteVenue();

  return (
    <SetupScreen title={t.venues.title} forbidden={isForbidden(venues.error)}>
      {notice.notice}
      <Button
        className="h-11 w-fit"
        onClick={(event) => {
          notice.remember(event.currentTarget);
          setEditing({ venue: null });
        }}
      >
        <PlusIcon aria-hidden="true" />
        {t.venues.add}
      </Button>

      <QueryState query={venues} loadingLabel={t.venues.loading}>
        {(rows) =>
          rows.length === 0 ? (
            <div className="grid justify-items-center gap-2 py-8 text-center">
              <p className="font-medium">{t.venues.none}</p>
              <p className="text-sm text-muted-foreground">{t.venues.noneHint}</p>
            </div>
          ) : (
            <ul aria-label={t.venues.list} className="grid gap-3">
              {rows.map((venue) => (
                <li key={venue.id}>
                  <VenueCard
                    venue={venue}
                    onEdit={(button) => {
                      notice.remember(button);
                      setEditing({ venue });
                    }}
                    onDelete={(button) => {
                      notice.remember(button);
                      remove.reset();
                      setDeleting(venue);
                    }}
                  />
                </li>
              ))}
            </ul>
          )
        }
      </QueryState>

      <Dialog
        open={editing !== null}
        onOpenChange={(open) => {
          if (!open) setEditing(null);
        }}
      >
        {editing && (
          <VenueSheet
            key={editing.venue?.id ?? 'new'}
            venue={editing.venue}
            onSaved={(name) => {
              const created = editing.venue === null;
              setEditing(null);
              notice.announce({ text: created ? t.setup.added(name) : t.setup.saved(name) });
            }}
            onClose={() => {
              setEditing(null);
            }}
            onCloseAutoFocus={notice.onCloseAutoFocus}
          />
        )}
      </Dialog>

      <ConfirmDialog
        open={deleting !== null}
        title={t.venues.deleteTitle(deleting?.name)}
        description={t.venues.deleteBody}
        confirmLabel={t.venues.deleteConfirm}
        pendingLabel={t.venues.deleting}
        destructive
        pending={remove.isPending}
        error={remove.error}
        onConfirm={() => {
          if (!deleting) return;
          remove.mutate(deleting.id, {
            onSuccess: () => {
              setDeleting(null);
              notice.announce({ text: t.venues.deleted(deleting.name) });
            },
          });
        }}
        onClose={() => {
          setDeleting(null);
          remove.reset();
        }}
        onCloseAutoFocus={notice.onCloseAutoFocus}
      />
    </SetupScreen>
  );
}

function VenueCard({
  venue,
  onEdit,
  onDelete,
}: {
  venue: Venue;
  onEdit: (button: HTMLElement) => void;
  onDelete: (button: HTMLElement) => void;
}) {
  const id = useId();
  const reasonId = `${id}-in-use`;
  return (
    <article aria-labelledby={id} className="grid gap-3 surface p-4">
      <div className="grid gap-0.5">
        <h2 id={id} className="text-base font-semibold">
          {venue.name}
        </h2>
        <p className="text-sm">{venue.address}</p>
        <p className="text-sm text-muted-foreground">{t.venues.courts(venue.courts)}</p>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button
          variant="outline"
          className="h-11 px-4"
          onClick={(event) => {
            onEdit(event.currentTarget);
          }}
        >
          {t.setup.edit} <span className="sr-only">{venue.name}</span>
        </Button>
        <Button
          variant="outline"
          className="h-11 px-4"
          disabled={venue.inUse}
          aria-describedby={venue.inUse ? reasonId : undefined}
          onClick={(event) => {
            onDelete(event.currentTarget);
          }}
        >
          {t.venues.delete} <span className="sr-only">{venue.name}</span>
        </Button>
      </div>
      {venue.inUse && (
        <p id={reasonId} className="text-sm text-muted-foreground">
          {t.venues.inUse}
        </p>
      )}
    </article>
  );
}
