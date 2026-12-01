import type { components } from '@/api/schema.gen';
import { isInstant } from '@/lib/dates';
import { formatDateTime, formatTime, lisbonDay } from '@/lib/lisbon';
import { t } from '@/i18n';

type Schemas = components['schemas'];

/** The districts of Portugal and the two autonomous regions, as the API names them (`District`), with the name to show. */
export const DISTRICTS = [
  { code: 'AVEIRO', name: 'Aveiro' },
  { code: 'BEJA', name: 'Beja' },
  { code: 'BRAGA', name: 'Braga' },
  { code: 'BRAGANCA', name: 'Bragança' },
  { code: 'CASTELO_BRANCO', name: 'Castelo Branco' },
  { code: 'COIMBRA', name: 'Coimbra' },
  { code: 'EVORA', name: 'Évora' },
  { code: 'FARO', name: 'Faro' },
  { code: 'GUARDA', name: 'Guarda' },
  { code: 'LEIRIA', name: 'Leiria' },
  { code: 'LISBOA', name: 'Lisboa' },
  { code: 'PORTALEGRE', name: 'Portalegre' },
  { code: 'PORTO', name: 'Porto' },
  { code: 'SANTAREM', name: 'Santarém' },
  { code: 'SETUBAL', name: 'Setúbal' },
  { code: 'VIANA_DO_CASTELO', name: 'Viana do Castelo' },
  { code: 'VILA_REAL', name: 'Vila Real' },
  { code: 'VISEU', name: 'Viseu' },
  { code: 'ACORES', name: 'Açores' },
  { code: 'MADEIRA', name: 'Madeira' },
] as const;

export const isDistrict = (code: string) => DISTRICTS.some((district) => district.code === code);

/** An event as the screens use it; the generated type marks every field optional, so the answer is read once, here. */
export interface EventView {
  id: string;
  title: string;
  startsAt: string;
  endsAt: string;
  location: string;
  district: string;
  districtName: string;
  description: string | undefined;
  registrationLink: string | undefined;
  registrationEmail: string | undefined;
  cancelled: boolean;
  /** Only in the public list: who organises it. */
  association?: { name: string; shortName: string };
}

export function toEvent(
  raw: Schemas['EventResponse'] | Schemas['PublicEventResponse'],
): EventView | null {
  const { id, startsAt, endsAt } = raw;
  if (!id || !isInstant(startsAt) || !isInstant(endsAt)) return null;
  const view: EventView = {
    id,
    title: raw.title ?? t.events.untitled,
    startsAt,
    endsAt,
    location: raw.location ?? '',
    district: raw.district ?? '',
    districtName: raw.districtName ?? raw.district ?? '',
    description: raw.description,
    registrationLink: raw.registrationLink,
    registrationEmail: raw.registrationEmail,
    cancelled: raw.status === 'CANCELLED',
  };
  if ('associationShortName' in raw && raw.associationShortName) {
    view.association = {
      name: raw.associationName ?? raw.associationShortName,
      shortName: raw.associationShortName,
    };
  }
  return view;
}

export function toEvents(raw: unknown): EventView[] {
  if (!Array.isArray(raw)) return [];
  return (raw as Schemas['PublicEventResponse'][])
    .map(toEvent)
    .filter((event): event is EventView => event !== null);
}

/** "Sat 14 Nov, 21:00 – 02:00 (next day)" in Lisbon time. */
export function eventWhen({ startsAt, endsAt }: Pick<EventView, 'startsAt' | 'endsAt'>): string {
  const nextDay = lisbonDay(endsAt) !== lisbonDay(startsAt) ? t.events.nextDay : '';
  return `${formatDateTime(startsAt)} – ${formatTime(endsAt)}${nextDay}`;
}

/** Only a plain web address becomes a link; the API checks this too, so anything else is shown as text. */
export const isWebLink = (link: string) => /^https?:\/\/[^\s]+$/i.test(link);

/** Only a plain address becomes a mailto: link. */
export const isPlainEmail = (email: string) => /^[^\s@?&#%,;<>]+@[^\s@?&#%,;<>]+$/.test(email);
