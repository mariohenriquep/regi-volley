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
      className="ml-auto inline-flex items-center gap-1.5 rounded-full px-2 py-1 text-primary underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"
      onClick={() => {
        setLocale(other);
      }}
    >
      <LanguagesIcon className="size-4" aria-hidden="true" />
      {t.language.switchTo}
    </button>
  );
}
