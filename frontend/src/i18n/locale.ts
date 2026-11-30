/**
 * The two languages of the app (docs/requirements.md, NFR "Usabilidade"): English and European Portuguese. The choice is
 * the user's saved one, else the browser's (any `pt` language gives Portuguese), else English.
 */
export const LOCALES = ['en', 'pt'] as const;
export type Locale = (typeof LOCALES)[number];

/** The BCP 47 tag each language formats dates and money with, and the `lang` of the page. */
export const INTL_TAG: Record<Locale, string> = { en: 'en-GB', pt: 'pt-PT' };

/**
 * Where the choice is kept: a convenience only, so every read and write tolerates blocked storage. The value is `en` or
 * `pt`, nothing personal, which is why this is the one allowed use of localStorage (the lint rule guards tokens and
 * personal data).
 */
export const STORAGE_KEY = 'regivolley.locale';

function isLocale(value: unknown): value is Locale {
  return value === 'en' || value === 'pt';
}

export function savedLocale(): Locale | undefined {
  try {
    // eslint-disable-next-line no-restricted-properties -- a language code, not personal data (see STORAGE_KEY)
    const value = window.localStorage.getItem(STORAGE_KEY);
    return isLocale(value) ? value : undefined;
  } catch {
    return undefined;
  }
}

export function saveLocale(locale: Locale): void {
  try {
    // eslint-disable-next-line no-restricted-properties -- a language code, not personal data (see STORAGE_KEY)
    window.localStorage.setItem(STORAGE_KEY, locale);
  } catch {
    // Private mode or blocked storage: the choice lasts until the page is closed.
  }
}

/** Forgets the saved choice (tests start from a clean slate with it). */
export function clearSavedLocale(): void {
  try {
    // eslint-disable-next-line no-restricted-properties -- a language code, not personal data (see STORAGE_KEY)
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Nothing saved where storage is blocked.
  }
}

/** The browser's preference: Portuguese when any listed language is Portuguese, English otherwise. */
export function browserLocale(languages: readonly string[]): Locale {
  return languages.some((language) => language.toLowerCase().startsWith('pt')) ? 'pt' : 'en';
}

export function initialLocale(): Locale {
  return (
    savedLocale() ??
    browserLocale(navigator.languages.length > 0 ? navigator.languages : [navigator.language])
  );
}
