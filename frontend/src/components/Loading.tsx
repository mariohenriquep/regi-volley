import { t } from '@/i18n';

export function Loading() {
  return (
    <p role="status" className="p-6 text-center text-muted-foreground">
      {t.common.loading}
    </p>
  );
}
