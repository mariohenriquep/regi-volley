import { Fragment, type ReactNode, useCallback, useMemo, useState } from 'react';
import { activateLocale, currentLocale } from './index';
import { type Locale, saveLocale } from './locale';
import { LocaleContext } from './context';

/**
 * Holds the language and changes it: the choice is saved, the page's `lang` updated, and the app below remounted under
 * a new key, so every text (including those built by plain functions) is read again in the new language. A remount
 * loses unsent input, which is acceptable for a choice made once.
 */
export function I18nProvider({ children }: { children: ReactNode }) {
  const [locale, setLocale] = useState<Locale>(() => {
    const initial = currentLocale();
    activateLocale(initial);
    return initial;
  });
  const change = useCallback((next: Locale) => {
    activateLocale(next);
    saveLocale(next);
    setLocale(next);
  }, []);
  const value = useMemo(() => ({ locale, setLocale: change }), [locale, change]);
  return (
    <LocaleContext.Provider value={value}>
      <Fragment key={locale}>{children}</Fragment>
    </LocaleContext.Provider>
  );
}
