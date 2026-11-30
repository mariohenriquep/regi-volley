import { ApiError } from '@/api/errors';
import { rateLimitText } from '@/components/form/problems';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { t } from '@/i18n';

/** Shows an error the way the API contract allows: its safe message, plus the request id for support. */
export function ErrorAlert({ error }: { error: unknown }) {
  const apiError = error instanceof ApiError ? error : null;
  const message =
    apiError?.status === 429 ? rateLimitText(apiError.retryAfterSeconds) : apiError?.message;
  return (
    <Alert variant="destructive">
      <AlertDescription>
        <p>{message ?? t.errors.generic}</p>
        {apiError?.requestId && <p className="text-xs">{t.common.reference(apiError.requestId)}</p>}
      </AlertDescription>
    </Alert>
  );
}
