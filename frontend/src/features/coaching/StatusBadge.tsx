import { Badge } from '@/components/ui/badge';
import { labelOf, t } from '@/i18n';

const VARIANT = new Map<string, 'secondary' | 'success' | 'destructive'>([
  ['SCHEDULED', 'secondary'],
  ['COMPLETED', 'success'],
  ['CANCELLED', 'destructive'],
]);

/** The session's status in words; a status this version does not know is shown as the API wrote it. */
export function StatusBadge({ status }: { status: string }) {
  return (
    <Badge variant={VARIANT.get(status) ?? 'outline'}>
      {labelOf(t.coaching.status, status) ?? status}
    </Badge>
  );
}
