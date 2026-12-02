import {
  CalendarCheckIcon,
  CheckIcon,
  ClipboardListIcon,
  ListOrderedIcon,
  MapPinIcon,
  RotateCcwIcon,
  TicketIcon,
  TrophyIcon,
  UserRoundIcon,
} from 'lucide-react';
import { type KeyboardEvent, useId, useRef, useState } from 'react';
import { SeatsMeter } from '@/components/SeatsMeter';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { t } from '@/i18n';
import { cn } from '@/lib/utils';

/**
 * "See it in action": small, working copies of real screens (book, waitlist, roster, events) that run in the page with
 * made-up data and never call the server. Each action shows the API call the real screen makes, so a visitor sees both
 * what the app does and that there is an API behind it. Names, districts and dates are sample data, not UI text.
 */
const TABS = [
  { key: 'book', icon: CalendarCheckIcon },
  { key: 'waitlist', icon: ListOrderedIcon },
  { key: 'coach', icon: ClipboardListIcon },
  { key: 'events', icon: TrophyIcon },
] as const;
type TabKey = (typeof TABS)[number]['key'];

/** The call a demo action stands for: what the real screen sends and what the API answers. */
interface ApiCall {
  method: 'GET' | 'POST' | 'PUT';
  path: string;
  status: number;
  note?: string;
}

export function LandingDemos() {
  const [active, setActive] = useState<TabKey>('book');
  const tabRefs = useRef<Partial<Record<TabKey, HTMLButtonElement | null>>>({});
  const id = useId();
  const demo = t.landing.demo;

  // Arrow keys move between tabs (the WAI-ARIA tabs pattern); the tab moved to is selected at once.
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const step = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[event.key];
    if (step === undefined) return;
    event.preventDefault();
    const index = TABS.findIndex((tab) => tab.key === active);
    const next = TABS[(index + step + TABS.length) % TABS.length]?.key ?? active;
    setActive(next);
    tabRefs.current[next]?.focus();
  };

  return (
    <section aria-labelledby="landing-demo" className="grid gap-6">
      <div className="grid gap-2">
        <h2 id="landing-demo" className="text-2xl font-extrabold tracking-tight md:text-3xl">
          {demo.title}
        </h2>
        <p className="max-w-prose text-muted-foreground">{demo.intro}</p>
      </div>
      <div className="grid gap-4 md:grid-cols-[minmax(0,17rem)_1fr] md:gap-6">
        <div
          role="tablist"
          aria-label={demo.tabsLabel}
          aria-orientation="vertical"
          onKeyDown={onKeyDown}
          className="-mx-4 flex snap-x gap-2 overflow-x-auto px-4 pb-1 md:mx-0 md:grid md:content-start md:overflow-visible md:px-0"
        >
          {TABS.map(({ key, icon: Icon }) => {
            const selected = key === active;
            return (
              <button
                key={key}
                ref={(element) => {
                  tabRefs.current[key] = element;
                }}
                type="button"
                role="tab"
                id={`${id}-tab-${key}`}
                aria-selected={selected}
                aria-controls={`${id}-panel`}
                tabIndex={selected ? 0 : -1}
                onClick={() => {
                  setActive(key);
                }}
                className={cn(
                  'grid min-w-56 snap-start grid-cols-[auto_1fr] items-start gap-x-3 gap-y-1 rounded-2xl p-3 text-left ring-1 transition-all outline-none focus-visible:ring-3 focus-visible:ring-ring/50 md:min-w-0',
                  selected
                    ? 'bg-card shadow-md ring-primary/40'
                    : 'ring-transparent hover:bg-card/60 hover:ring-foreground/10',
                )}
              >
                <span
                  className={cn(
                    'row-span-2 inline-flex size-9 items-center justify-center rounded-xl transition-colors',
                    selected ? 'bg-brand text-white' : 'bg-muted text-muted-foreground',
                  )}
                >
                  <Icon className="size-4" aria-hidden="true" />
                </span>
                <span className="text-sm font-bold">{demo.tabs[key].title}</span>
                <span className="text-xs text-muted-foreground">{demo.tabs[key].body}</span>
              </button>
            );
          })}
        </div>
        <div
          role="tabpanel"
          id={`${id}-panel`}
          aria-labelledby={`${id}-tab-${active}`}
          // One remount per tab: every demo starts from its first state, and the panel fades in.
          key={active}
          className="surface relative grid content-start gap-4 overflow-clip p-4 duration-300 animate-in fade-in slide-in-from-bottom-2 md:p-6 motion-reduce:animate-none"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-24 -right-24 size-56 rounded-full bg-brand opacity-15 blur-3xl"
          />
          {active === 'book' && <BookDemo />}
          {active === 'waitlist' && <WaitlistDemo />}
          {active === 'coach' && <CoachDemo />}
          {active === 'events' && <EventsDemo />}
        </div>
      </div>
    </section>
  );
}

/** The request behind the last action, as a terminal line. Announced politely, so a screen reader hears each result. */
function ApiLine({ call }: { call: ApiCall | undefined }) {
  return (
    <div
      aria-live="polite"
      className="grid min-h-16 gap-1 rounded-xl bg-console px-4 py-3 font-mono text-xs text-console-foreground ring-1 ring-white/10"
    >
      <span className="text-[0.65rem] tracking-widest uppercase opacity-60">
        {t.landing.demo.apiLabel}
      </span>
      {call ? (
        <span
          key={`${call.method} ${call.path} ${String(call.status)} ${call.note ?? ''}`}
          className="flex flex-wrap items-center gap-x-2 gap-y-1 duration-300 animate-in fade-in slide-in-from-left-1 motion-reduce:animate-none"
        >
          <span className="font-bold text-highlight">{call.method}</span>
          <span className="break-all">{call.path}</span>
          <span className="rounded bg-white/15 px-1.5 font-bold">{call.status}</span>
          {call.note && <span className="opacity-75">· {call.note}</span>}
        </span>
      ) : (
        <span className="opacity-50">…</span>
      )}
    </div>
  );
}

const CREDITS = 10;
const FREE_SEATS = 3;

function BookDemo() {
  const text = t.landing.demo.book;
  const [booked, setBooked] = useState(false);
  const [call, setCall] = useState<ApiCall>();
  const [message, setMessage] = useState<string>();
  const free = booked ? FREE_SEATS - 1 : FREE_SEATS;
  return (
    <>
      <div className="grid gap-4 rounded-2xl bg-background/60 p-4 ring-1 ring-foreground/10">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-sm font-semibold text-primary">{text.day}</p>
            <p className="text-2xl font-extrabold tracking-tight">{text.time}</p>
          </div>
          {booked && (
            <Badge className="bg-success-soft text-success duration-300 animate-in zoom-in-75 motion-reduce:animate-none">
              <CheckIcon aria-hidden="true" />
              {text.booked}
            </Badge>
          )}
        </div>
        <div className="grid gap-1 text-sm">
          <p className="font-semibold">{text.group}</p>
          <p className="inline-flex items-center gap-1.5 text-muted-foreground">
            <MapPinIcon className="size-4" aria-hidden="true" />
            {text.venue}
          </p>
        </div>
        <SeatsMeter taken={14 - free} capacity={14}>
          <p className="text-sm text-muted-foreground">{text.seats(free)}</p>
        </SeatsMeter>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="inline-flex items-center gap-1.5 text-sm text-muted-foreground">
            <TicketIcon className="size-4" aria-hidden="true" />
            {text.credits(booked ? CREDITS - 1 : CREDITS)}
          </p>
          <Button
            variant={booked ? 'outline' : 'default'}
            onClick={() => {
              if (booked) {
                setCall({
                  method: 'POST',
                  path: '/api/v1/sessions/42/bookings/7/cancellation',
                  status: 200,
                  note: 'CANCELLED',
                });
                setMessage(text.cancelled);
              } else {
                setCall({
                  method: 'POST',
                  path: '/api/v1/sessions/42/bookings',
                  status: 201,
                  note: 'CONFIRMED',
                });
                setMessage(undefined);
              }
              setBooked(!booked);
            }}
          >
            {booked ? text.cancel : text.book}
          </Button>
        </div>
        {message && <p className="text-sm text-muted-foreground">{message}</p>}
      </div>
      <ApiLine call={call} />
    </>
  );
}

const WAITING = ['Ana', 'Rui', 'Inês'];

function WaitlistDemo() {
  const text = t.landing.demo.waitlist;
  const [queue, setQueue] = useState(WAITING);
  const [promoted, setPromoted] = useState<string>();
  const [call, setCall] = useState<ApiCall>();
  return (
    <>
      <div className="grid gap-4 rounded-2xl bg-background/60 p-4 ring-1 ring-foreground/10">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="font-semibold">{t.landing.demo.book.time}</p>
          <Badge className="bg-warning-soft text-warning">{text.full}</Badge>
        </div>
        <div className="grid gap-2">
          <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
            {text.queue}
          </p>
          {queue.length === 0 ? (
            <p className="text-sm text-muted-foreground">{text.empty}</p>
          ) : (
            <ol className="grid gap-2">
              {queue.map((name, index) => (
                <li
                  key={name}
                  className="flex items-center gap-3 rounded-xl bg-card px-3 py-2 text-sm ring-1 ring-foreground/10 duration-300 animate-in fade-in slide-in-from-bottom-1 motion-reduce:animate-none"
                >
                  <span className="inline-flex size-6 items-center justify-center rounded-full bg-muted text-xs font-bold">
                    {index + 1}
                  </span>
                  {name}
                </li>
              ))}
            </ol>
          )}
        </div>
        {promoted && (
          <p
            key={promoted}
            className="inline-flex items-center gap-2 rounded-xl bg-success-soft px-3 py-2 text-sm font-semibold text-success duration-300 animate-in zoom-in-95 motion-reduce:animate-none"
          >
            <CheckIcon className="size-4" aria-hidden="true" />
            {text.promoted(promoted)}
          </p>
        )}
        <div className="flex flex-wrap gap-2">
          <Button
            disabled={queue.length === 0}
            onClick={() => {
              const [next, ...rest] = queue;
              if (next === undefined) return;
              setQueue(rest);
              setPromoted(next);
              setCall({
                method: 'POST',
                path: '/api/v1/sessions/42/bookings/3/cancellation',
                status: 200,
                note: text.result(next),
              });
            }}
          >
            {text.someoneCancels}
          </Button>
          {queue.length < WAITING.length && (
            <Button
              variant="ghost"
              onClick={() => {
                setQueue(WAITING);
                setPromoted(undefined);
                setCall(undefined);
              }}
            >
              <RotateCcwIcon aria-hidden="true" />
              {t.landing.demo.reset}
            </Button>
          )}
        </div>
      </div>
      <ApiLine call={call} />
    </>
  );
}

const ROSTER = ['Joana', 'Miguel', 'Sofia', 'Tiago', 'Beatriz'];

function CoachDemo() {
  const text = t.landing.demo.coach;
  const [present, setPresent] = useState<ReadonlySet<string>>(new Set(['Joana', 'Sofia']));
  const [call, setCall] = useState<ApiCall>();
  return (
    <>
      <div className="grid gap-3 rounded-2xl bg-background/60 p-4 ring-1 ring-foreground/10">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="font-semibold">{text.session}</p>
          <p className="text-sm text-muted-foreground">
            {text.present(present.size, ROSTER.length)}
          </p>
        </div>
        <ul className="grid gap-2">
          {ROSTER.map((name) => {
            const here = present.has(name);
            return (
              <li key={name}>
                <button
                  type="button"
                  aria-pressed={here}
                  aria-label={text.mark(name)}
                  onClick={() => {
                    const next = new Set(present);
                    if (here) next.delete(name);
                    else next.add(name);
                    setPresent(next);
                    setCall({
                      method: 'PUT',
                      path: '/api/v1/sessions/42/attendance',
                      status: 204,
                      note: `${name}: ${here ? 'ABSENT' : 'PRESENT'}`,
                    });
                  }}
                  className={cn(
                    'flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left text-sm ring-1 transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50',
                    here
                      ? 'bg-success-soft font-semibold text-success ring-success/30'
                      : 'bg-card ring-foreground/10 hover:bg-muted',
                  )}
                >
                  <span
                    className={cn(
                      'inline-flex size-6 items-center justify-center rounded-full transition-colors',
                      here ? 'bg-success text-white' : 'bg-muted text-muted-foreground',
                    )}
                  >
                    {here ? (
                      <CheckIcon className="size-3.5" aria-hidden="true" />
                    ) : (
                      <UserRoundIcon className="size-3.5" aria-hidden="true" />
                    )}
                  </span>
                  {name}
                </button>
              </li>
            );
          })}
        </ul>
      </div>
      <ApiLine call={call} />
    </>
  );
}

const EVENTS = [
  { key: 'winter', district: 'Lisboa', date: '13/12/2026' },
  { key: 'beach', district: 'Porto', date: '20/12/2026' },
  { key: 'kids', district: 'Lisboa', date: '10/01/2027' },
  { key: 'masters', district: 'Braga', date: '17/01/2027' },
] as const;
const DISTRICTS = ['Lisboa', 'Porto', 'Braga'] as const;

function EventsDemo() {
  const text = t.landing.demo.events;
  const [district, setDistrict] = useState<(typeof DISTRICTS)[number]>('Lisboa');
  const [call, setCall] = useState<ApiCall>();
  const found = EVENTS.filter((event) => event.district === district);
  return (
    <>
      <div className="grid gap-4 rounded-2xl bg-background/60 p-4 ring-1 ring-foreground/10">
        <div role="group" aria-label={text.district} className="flex flex-wrap gap-2">
          {DISTRICTS.map((name) => (
            <button
              key={name}
              type="button"
              aria-pressed={name === district}
              onClick={() => {
                setDistrict(name);
                const count = EVENTS.filter((event) => event.district === name).length;
                setCall({
                  method: 'GET',
                  path: `/api/v1/public/events?district=${name}`,
                  status: 200,
                  note: text.found(count),
                });
              }}
              className={cn(
                'rounded-full px-3 py-1.5 text-sm font-semibold ring-1 transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50',
                name === district
                  ? 'bg-primary text-primary-foreground ring-primary'
                  : 'bg-card ring-foreground/15 hover:bg-muted',
              )}
            >
              {name}
            </button>
          ))}
        </div>
        <ul className="grid gap-2">
          {found.map((event) => (
            <li
              key={event.key}
              className="flex items-center gap-3 rounded-xl bg-card px-3 py-2 ring-1 ring-foreground/10 duration-300 animate-in fade-in slide-in-from-bottom-1 motion-reduce:animate-none"
            >
              <span className="grid w-14 shrink-0 place-items-center rounded-lg bg-muted py-1 text-xs font-bold">
                {event.date.slice(0, 5)}
              </span>
              <span className="grid">
                <span className="text-sm font-semibold">{text.items[event.key]}</span>
                <span className="text-xs text-muted-foreground">
                  {event.district} · {event.date}
                </span>
              </span>
            </li>
          ))}
        </ul>
      </div>
      <ApiLine call={call} />
    </>
  );
}
