import { t } from '@/i18n';
import { POLICY_VERSION } from '@/lib/privacy';
import { usePageTitle } from '@/lib/usePageTitle';

/**
 * Stub of the privacy policy the consent checkboxes link to. The wording is a placeholder that says what the app does
 * today; the final text comes from the association's legal review, and then `POLICY_VERSION` changes. Each language's
 * text is pinned per version in `PrivacyPage.test.tsx`.
 */
export function PrivacyPage() {
  usePageTitle(t.privacy.title);
  return (
    <article className="grid gap-4">
      <h1 className="text-2xl font-semibold">{t.privacy.title}</h1>
      <p className="text-sm text-muted-foreground">
        {t.privacy.version(POLICY_VERSION)} {t.privacy.placeholder}
      </p>
      <section className="grid gap-2" aria-labelledby="privacy-data">
        <h2 id="privacy-data" className="text-lg font-semibold">
          {t.privacy.collectTitle}
        </h2>
        <p>{t.privacy.collect}</p>
      </section>
      <section className="grid gap-2" aria-labelledby="privacy-use">
        <h2 id="privacy-use" className="text-lg font-semibold">
          {t.privacy.useTitle}
        </h2>
        <p>{t.privacy.use}</p>
      </section>
      <section className="grid gap-2" aria-labelledby="privacy-keep">
        <h2 id="privacy-keep" className="text-lg font-semibold">
          {t.privacy.keepTitle}
        </h2>
        <p>{t.privacy.keep}</p>
      </section>
    </article>
  );
}
