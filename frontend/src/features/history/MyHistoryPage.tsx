import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { QueryState } from '@/components/QueryState';
import { labelOf, t } from '@/i18n';
import { dayHeading, formatTime, lisbonDay } from '@/lib/lisbon';
import { usePageTitle } from '@/lib/usePageTitle';
import type { History } from './entries';
import { useHistory } from './useHistory';

type Variant = 'success' | 'warning' | 'destructive' | 'secondary';

/** A Map, not an object: the status is the API's text, and `VARIANT['constructor']` must not find anything. */
const VARIANT = new Map<string, Variant>([
  ['ATTENDED', 'success'],
  ['NO_SHOW', 'destructive'],
  ['CONFIRMED', 'secondary'],
  ['WAITLISTED', 'warning'],
]);

/** My history (US-18): the last three months, newest first as the API sends them, and the no-show warning (RN-11). */
export function MyHistoryPage() {
  usePageTitle(t.history.title);
  const history = useHistory();
  return (
    <section className="grid gap-4">
      <h1 className="text-2xl font-semibold">{t.history.title}</h1>
      <QueryState query={history} loadingLabel={t.history.loading}>
        {(data) => <Entries history={data} />}
      </QueryState>
    </section>
  );
}

function Entries({ history }: { history: History }) {
  const { noShowsThisMonth, noShowLimit, nearLimit, entries } = history;
  const reached = noShowLimit > 0 && noShowsThisMonth >= noShowLimit;
  return (
    <>
      <p className="text-sm text-muted-foreground">
        {t.history.noShowsThisMonth(noShowsThisMonth, noShowLimit)}
      </p>
      {nearLimit && (
        <Alert variant="destructive">
          <AlertDescription>
            {reached
              ? t.history.limitReached(noShowsThisMonth, noShowLimit)
              : t.history.limitNear(noShowsThisMonth, noShowLimit)}{' '}
            {t.history.cancelInTime}
          </AlertDescription>
        </Alert>
      )}
      {entries.length === 0 ? (
        <div className="grid gap-1 py-8 text-center">
          <p className="font-medium">{t.history.none}</p>
          <p className="text-sm text-muted-foreground">{t.history.noneHint}</p>
        </div>
      ) : (
        <ul className="grid gap-3">
          {entries.map((entry) => {
            const variant = VARIANT.get(entry.status);
            const label = labelOf(t.history.status, entry.status);
            return (
              <li
                key={entry.bookingId}
                className="flex items-start justify-between gap-2 surface p-4"
              >
                <div className="grid gap-0.5">
                  <p className="font-medium">{dayHeading(lisbonDay(entry.startsAt))}</p>
                  <p className="text-sm text-muted-foreground">
                    {formatTime(entry.startsAt)} – {formatTime(entry.endsAt)}
                  </p>
                  {entry.trainingGroupName && <p className="text-sm">{entry.trainingGroupName}</p>}
                  {entry.venueName && (
                    <p className="text-sm text-muted-foreground">{entry.venueName}</p>
                  )}
                </div>
                <Badge variant={variant ?? 'secondary'}>{label ?? entry.status}</Badge>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
