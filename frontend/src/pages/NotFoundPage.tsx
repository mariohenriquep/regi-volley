import { Link } from 'react-router';
import { t } from '@/i18n';

export function NotFoundPage() {
  return (
    <section className="grid gap-4">
      <h1 className="text-2xl font-semibold">{t.notFound.title}</h1>
      <p>{t.notFound.body}</p>
      <Link to="/" className="text-primary underline underline-offset-4">
        {t.notFound.home}
      </Link>
    </section>
  );
}
