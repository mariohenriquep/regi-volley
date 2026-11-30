import { ExternalLinkIcon, MailIcon } from 'lucide-react';
import { useId, type ReactNode } from 'react';
import { Link } from 'react-router';
import { Badge } from '@/components/ui/badge';
import { buttonVariants } from '@/components/ui/button';
import { type EventView, eventWhen, isPlainEmail, isWebLink } from './model';
import { t } from '@/i18n';

/** One event: when, where, who organises it, what it is, and how to sign up (a link out or an email). */
export function EventCard({
  event,
  showOrganiser = true,
  actions,
}: {
  event: EventView;
  showOrganiser?: boolean;
  actions?: ReactNode;
}) {
  const titleId = useId();
  const { title, location, districtName, description, association, cancelled } = event;
  return (
    <article aria-labelledby={titleId} className="grid gap-2 surface p-4">
      <div className="flex items-start justify-between gap-2">
        <h3 id={titleId} className="text-base font-semibold">
          {title}
        </h3>
        {cancelled && <Badge variant="destructive">{t.events.cancelled}</Badge>}
      </div>
      <p className="text-sm font-medium">{eventWhen(event)}</p>
      <p className="text-sm text-muted-foreground">
        {location} · {districtName}
      </p>
      {showOrganiser && association && (
        <p className="text-sm">
          {t.events.by}{' '}
          <Link
            to={`/a/${encodeURIComponent(association.shortName)}`}
            className="text-primary underline underline-offset-4"
          >
            {association.name}
          </Link>
        </p>
      )}
      {description && <p className="text-sm whitespace-pre-line">{description}</p>}
      {!cancelled && <SignUp event={event} />}
      {actions}
    </article>
  );
}

function SignUp({ event }: { event: EventView }) {
  const { registrationLink: link, registrationEmail: email, title } = event;
  const look = buttonVariants({ variant: 'outline', className: 'h-11 w-fit' });
  if (link) {
    return isWebLink(link) ? (
      <a href={link} target="_blank" rel="noopener noreferrer nofollow" className={look}>
        <ExternalLinkIcon aria-hidden="true" />
        {t.events.signUp} <span className="sr-only">{t.events.signUpFor(title)}</span>
      </a>
    ) : (
      <p className="text-sm">{t.events.signUpText(link)}</p>
    );
  }
  if (email) {
    return isPlainEmail(email) ? (
      <a href={`mailto:${email}`} className={look}>
        <MailIcon aria-hidden="true" />
        {t.events.signUpByEmail} <span className="sr-only">{t.events.signUpByEmailFor(title)}</span>
      </a>
    ) : (
      <p className="text-sm">{t.events.signUpByEmailText(email)}</p>
    );
  }
  return null;
}
