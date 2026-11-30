import type { components } from '@/api/schema.gen';

type Schemas = components['schemas'];

/** The API's limits for the rules (`AssociationSettingsRequest`), which the domain checks again. */
export const RULE_LIMITS = {
  bookingWindowDays: { min: 1, max: 60 },
  freeCancellationHours: { min: 0, max: 168 },
  noShowLimit: { min: 1, max: 31 },
  sessionGenerationWeeks: { min: 1, max: 12 },
} as const;
export type RuleName = keyof typeof RULE_LIMITS;

/** The API's text limits. */
export const MAX_NAME = 100;
export const MAX_LOCALITY = 100;
export const MAX_EMAIL = 254;
export const MAX_NIF = 20;

/** The association as its administrators edit it. The generated type marks every field optional, so it is read once, here. */
export interface Settings {
  name: string;
  shortName: string;
  nif: string;
  locality: string;
  contactEmail: string;
  bookingWindowDays: number;
  freeCancellationHours: number;
  noShowLimit: number;
  sessionGenerationWeeks: number;
}

const whole = (value: unknown): value is number =>
  typeof value === 'number' && Number.isInteger(value);

export function toSettings(raw: Schemas['AssociationSettingsResponse']): Settings | null {
  if (
    !raw.shortName ||
    !whole(raw.bookingWindowDays) ||
    !whole(raw.freeCancellationHours) ||
    !whole(raw.noShowLimit) ||
    !whole(raw.sessionGenerationWeeks)
  ) {
    return null;
  }
  return {
    name: raw.name ?? '',
    shortName: raw.shortName,
    nif: raw.nif ?? '',
    locality: raw.locality ?? '',
    contactEmail: raw.contactEmail ?? '',
    bookingWindowDays: raw.bookingWindowDays,
    freeCancellationHours: raw.freeCancellationHours,
    noShowLimit: raw.noShowLimit,
    sessionGenerationWeeks: raw.sessionGenerationWeeks,
  };
}
