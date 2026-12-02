import { LanguagesIcon } from 'lucide-react';
import { t } from './index';
import { useLocale } from './context';

/**
 * Switches between English and Portuguese. It names the other language in that language ("Português" / "English"),
 * marked with its own `lang`, so a screen reader pronounces it right; the accessible name says what it does.
 */
export function LanguageSwitch() {
  const { locale, setLocale } = useLocale();
  const other = locale === 'en' ? 'pt' : 'en';
  return (
    <button
      type="button"
      lang={other === 'pt' ? 'pt-PT' : 'en-GB'}
      aria-label={t.language.switchLabel}
      className="inline-flex h-9 items-center gap-1.5 rounded-full px-2.5 text-sm font-medium text-header-foreground outline-none hover:bg-header-foreground/8 focus-visible:ring-3 focus-visible:ring-highlight/60"
      onClick={() => {
        setLocale(other);
      }}
    >
      <LanguagesIcon className="size-4" aria-hidden="true" />
      {/* The language's name from a tablet up; its two-letter code on a phone, where the top bar is narrow. */}
      <span className="hidden sm:inline">{t.language.switchTo}</span>
      <span className="sm:hidden" aria-hidden="true">
        {t.language.code}
      </span>
    </button>
  );
}
