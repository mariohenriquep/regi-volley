import { en, type Catalog } from './en';
import { INTL_TAG, initialLocale, type Locale } from './locale';
import { pt } from './pt';

const CATALOGS: Record<Locale, Catalog> = { en, pt };

let active: Locale = initialLocale();

/** The language the app is showing now. */
export function currentLocale(): Locale {
  return active;
}

/** The BCP 47 tag of the language the app is showing now (`en-GB` or `pt-PT`), for `Intl` formatters. */
export function currentTag(): string {
  return INTL_TAG[active];
}

/**
 * Switches the language for everything rendered from now on. Only the {@link I18nProvider} calls it, and it remounts the
 * app right after, so nothing keeps text from the previous language.
 */
export function activateLocale(locale: Locale): void {
  active = locale;
  if (typeof document !== 'undefined') document.documentElement.lang = INTL_TAG[locale];
}

/**
 * The texts of the active language: `t.nav.sessions`, `t.errors.rateLimited(30)`. Usable from components and plain
 * functions alike, because a language change remounts the app. The English catalogue is the source; TypeScript makes the
 * Portuguese one carry every key with the same shape.
 */
export const t: Catalog = new Proxy({} as Catalog, {
  get: (_target, key: string | symbol) => CATALOGS[active][key as keyof Catalog],
});

export type { Catalog, Locale };

/**
 * The label for a value the API sends as text (a status, a plan type, a weekday), or `undefined` for one this version
 * does not know. Own keys only: a lookup of "constructor" finds nothing.
 */
export function labelOf(
  labels: Readonly<Record<string, string>>,
  value: string,
): string | undefined {
  return Object.hasOwn(labels, value) ? labels[value] : undefined;
}
