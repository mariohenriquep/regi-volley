import {
  ArrowRightIcon,
  CalendarCheckIcon,
  ClipboardListIcon,
  ListOrderedIcon,
  LogInIcon,
  MapPinIcon,
  SmartphoneIcon,
  TicketIcon,
  TrophyIcon,
} from 'lucide-react';
import { Link } from 'react-router';
import { BrandMark } from '@/components/BrandMark';
import { SeatsMeter } from '@/components/SeatsMeter';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { t } from '@/i18n';
import { usePageTitle } from '@/lib/usePageTitle';

/** Each `key` is a key of `t.landing.features`, read when rendering so it follows the active language. */
const FEATURES = [
  { key: 'book', icon: CalendarCheckIcon },
  { key: 'waitlist', icon: ListOrderedIcon },
  { key: 'plans', icon: TicketIcon },
  { key: 'coach', icon: ClipboardListIcon },
  { key: 'events', icon: TrophyIcon },
  { key: 'anywhere', icon: SmartphoneIcon },
] as const;

const STEPS = ['register', 'join', 'play'] as const;

/**
 * The landing page: what RegiVolley is, for a visitor who is not signed in, with the two ways in (sign in, register an
 * association) and how a member joins. Colours come only from the theme tokens, so it follows light/dark and any future
 * visual direction.
 */
export function LandingPage() {
  usePageTitle(t.landing.pageTitle);
  return (
    <div className="grid gap-12 md:gap-16">
      <Hero />
      <Features />
      <Steps />
      <FinalCall />
    </div>
  );
}

function Hero() {
  return (
    <section
      aria-labelledby="landing-title"
      className="relative isolate overflow-hidden rounded-3xl bg-header px-6 py-10 text-header-foreground md:px-10 md:py-14"
    >
      {/* Decoration: a large ball mark bleeding off the corner and a soft glow behind the preview card. */}
      <BrandMark className="pointer-events-none absolute -top-16 -right-16 -z-10 size-72 opacity-15 md:size-96" />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 left-1/3 -z-10 size-80 rounded-full bg-primary/40 blur-3xl"
      />
      <div className="grid items-center gap-10 md:grid-cols-[1.15fr_1fr]">
        <div className="grid gap-5">
          <p className="inline-flex w-fit items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold tracking-wide uppercase ring-1 ring-white/15">
            <span aria-hidden="true" className="size-1.5 rounded-full bg-highlight" />
            {t.landing.eyebrow}
          </p>
          <h1
            id="landing-title"
            className="text-4xl leading-[1.05] font-extrabold tracking-tight md:text-5xl"
          >
            {t.landing.title}
          </h1>
          <p className="max-w-prose text-base text-header-foreground/80 md:text-lg">
            {t.landing.lead}
          </p>
          <div className="flex flex-wrap gap-3">
            <Button
              asChild
              size="lg"
              className="h-11 bg-highlight px-5 text-highlight-foreground hover:bg-highlight/90"
            >
              <Link to="/login">
                <LogInIcon aria-hidden="true" />
                {t.landing.signIn}
              </Link>
            </Button>
            <Button
              asChild
              size="lg"
              variant="outline"
              className="h-11 border-white/30 bg-white/5 px-5 text-header-foreground hover:bg-white/15 hover:text-header-foreground dark:border-white/30 dark:bg-white/5 dark:hover:bg-white/15"
            >
              <Link to="/register">
                {t.landing.register}
                <ArrowRightIcon aria-hidden="true" />
              </Link>
            </Button>
          </div>
          <p className="text-sm text-header-foreground/70">{t.landing.memberHint}</p>
        </div>
        <SessionPreview />
      </div>
    </section>
  );
}

/** A picture of the product: a session card as members see it. Illustrative, so it is a figure, not a real control. */
function SessionPreview() {
  const preview = t.landing.preview;
  return (
    <figure
      aria-label={preview.label}
      className="relative mx-auto w-full max-w-sm rotate-1 md:rotate-2"
    >
      <div className="surface grid gap-4 p-5 shadow-2xl shadow-black/30">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-sm font-semibold text-primary">{preview.day}</p>
            <p className="text-2xl font-extrabold tracking-tight">{preview.time}</p>
          </div>
          <Badge className="bg-success-soft text-success">{preview.booked}</Badge>
        </div>
        <div className="grid gap-1 text-sm">
          <p className="font-semibold">{preview.group}</p>
          <p className="inline-flex items-center gap-1.5 text-muted-foreground">
            <MapPinIcon className="size-4" aria-hidden="true" />
            {preview.venue}
          </p>
        </div>
        <SeatsMeter taken={11} capacity={14}>
          <p className="text-sm text-muted-foreground">{preview.seats}</p>
        </SeatsMeter>
      </div>
      <div
        aria-hidden="true"
        className="surface absolute -bottom-5 -left-4 flex -rotate-3 items-center gap-2 px-3 py-2 text-sm font-semibold md:-left-8"
      >
        <ListOrderedIcon className="size-4 text-warning" />
        {preview.waitlist}
      </div>
    </figure>
  );
}

function Features() {
  return (
    <section aria-labelledby="landing-features" className="grid gap-6">
      <h2 id="landing-features" className="text-2xl font-extrabold tracking-tight md:text-3xl">
        {t.landing.featuresTitle}
      </h2>
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {FEATURES.map(({ key, icon: Icon }) => (
          <li
            key={key}
            className="surface group grid content-start gap-3 p-5 transition-shadow hover:shadow-lg"
          >
            <span className="inline-flex size-10 items-center justify-center rounded-xl bg-secondary text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
              <Icon className="size-5" aria-hidden="true" />
            </span>
            <h3 className="text-base font-bold">{t.landing.features[key].title}</h3>
            <p className="text-sm text-muted-foreground">{t.landing.features[key].body}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Steps() {
  return (
    <section aria-labelledby="landing-steps" className="grid gap-6">
      <h2 id="landing-steps" className="text-2xl font-extrabold tracking-tight md:text-3xl">
        {t.landing.stepsTitle}
      </h2>
      <ol className="grid gap-4 md:grid-cols-3">
        {STEPS.map((key, index) => (
          <li key={key} className="grid content-start gap-2 border-l-4 border-highlight pl-4">
            <span aria-hidden="true" className="text-4xl font-extrabold text-primary/25">
              {String(index + 1).padStart(2, '0')}
            </span>
            <h3 className="text-base font-bold">{t.landing.steps[key].title}</h3>
            <p className="text-sm text-muted-foreground">{t.landing.steps[key].body}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}

function FinalCall() {
  return (
    <section
      aria-labelledby="landing-cta"
      className="surface grid gap-5 p-6 md:grid-cols-[1fr_auto] md:items-center md:p-8"
    >
      <div className="grid gap-2">
        <h2 id="landing-cta" className="text-2xl font-extrabold tracking-tight">
          {t.landing.ctaTitle}
        </h2>
        <p className="text-muted-foreground">{t.landing.ctaBody}</p>
        <Link to="/events" className="w-fit text-sm text-primary underline underline-offset-4">
          {t.landing.seeEvents}
        </Link>
      </div>
      <div className="flex flex-wrap gap-3">
        <Button asChild size="lg" className="h-11 px-5">
          <Link to="/login">{t.landing.signIn}</Link>
        </Button>
        <Button asChild size="lg" variant="outline" className="h-11 px-5">
          <Link to="/register">{t.landing.register}</Link>
        </Button>
      </div>
    </section>
  );
}
