import { ApiError } from '@/api/errors';
import { t } from '@/i18n';

/** An error as one sentence for a notice: the API's own message (safe to show) and the reference to quote to support. */
export function errorText(error: unknown): string {
  if (!(error instanceof ApiError)) return t.errors.generic;
  return error.requestId ? t.members.reference(error.message, error.requestId) : error.message;
}
