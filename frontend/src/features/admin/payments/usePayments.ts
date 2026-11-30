import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { unwrap } from '@/api/errors';
import { useAuth } from '@/auth/context';
import type { ApiClient } from '@/auth/session';
import { membersKey } from '../members/useMembers';
import {
  type PaymentMethod,
  type PaymentStatus,
  type SubscriptionEntry,
  type SubscriptionLedger,
  toEntries,
  toLedger,
} from './model';

/** Every query about subscriptions and their payments starts with this key. */
export const subscriptionsKey = ['subscriptions'] as const;

/** The subscriptions in one payment status (US-22), in the API's default window of end dates. */
export function useSubscriptionsByStatus(status: PaymentStatus) {
  const { api } = useAuth();
  return useQuery({
    queryKey: [...subscriptionsKey, 'list', status],
    queryFn: async (): Promise<SubscriptionEntry[]> =>
      toEntries(
        await unwrap(
          api.GET('/api/v1/subscriptions', { params: { query: { paymentStatus: status } } }),
        ),
      ),
  });
}

/** One subscription's ledger: price, paid, outstanding and every payment and reversal, oldest first (US-21, RN-19). */
export function useLedger(subscriptionId: string) {
  const { api } = useAuth();
  return useQuery({
    queryKey: [...subscriptionsKey, 'ledger', subscriptionId],
    queryFn: async (): Promise<SubscriptionLedger | null> =>
      toLedger(
        await unwrap(
          api.GET('/api/v1/subscriptions/{subscriptionId}/payments', {
            params: { path: { subscriptionId } },
          }),
        ),
      ),
  });
}

/**
 * A change to what a subscription owes or holds. Whatever the answer (a refusal included: the page may be stale), the
 * subscription lists, the ledgers and the members (whose detail shows the paid amounts) are read again.
 */
function useBillingMutation<Variables, Result>(
  run: (api: ApiClient, variables: Variables) => Promise<Result>,
) {
  const { api } = useAuth();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (variables: Variables) => run(api, variables),
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: subscriptionsKey });
      void queryClient.invalidateQueries({ queryKey: membersKey });
    },
  });
}

export interface PaymentBody {
  amountCents: number;
  method: PaymentMethod;
  paidOn: string;
}

/** Records a payment (US-21, RN-17); the answer says the new status and what is still due. */
export function useRecordPayment(subscriptionId: string) {
  return useBillingMutation(async (api, body: PaymentBody) => {
    const answer = await unwrap(
      api.POST('/api/v1/subscriptions/{subscriptionId}/payments', {
        params: { path: { subscriptionId } },
        body,
      }),
    );
    return { paymentStatus: answer.paymentStatus ?? '', outstandingCents: answer.outstandingCents };
  });
}

/** Reverses one payment (RN-19): a new line of the same amount, counted negatively. */
export function useReversePayment() {
  return useBillingMutation(async (api, paymentId: string) => {
    const answer = await unwrap(
      api.POST('/api/v1/payments/{paymentId}/reversal', { params: { path: { paymentId } } }),
    );
    return { paymentStatus: answer.paymentStatus ?? '', outstandingCents: answer.outstandingCents };
  });
}

/** Marks a pending subscription as overdue (RN-18): the member cannot book until it is paid. */
export function useMarkOverdue() {
  return useBillingMutation(async (api, subscriptionId: string) => {
    await unwrap(
      api.POST('/api/v1/subscriptions/{subscriptionId}/overdue-marking', {
        params: { path: { subscriptionId } },
      }),
    );
  });
}

/** Gives a member a plan (US-20); the API refuses an overlap with what the member already holds (RN-16). */
export function useAssignPlan(memberId: string) {
  return useBillingMutation(async (api, body: { planId: string; startDate?: string }) => {
    await unwrap(
      api.POST('/api/v1/members/{memberId}/subscriptions', {
        params: { path: { memberId } },
        body,
      }),
    );
  });
}

/**
 * The CSV of one payment status (US-22), fetched with the session's token and handed to the browser as a file. The API
 * writes the file (RFC 4180, a byte order mark, formula cells neutralised); the client never builds or edits it.
 */
export function useCsvExport() {
  const { api } = useAuth();
  return useMutation({
    mutationFn: async (status: PaymentStatus) => {
      const blob = await unwrap(
        api.GET('/api/v1/subscriptions/export', {
          params: { query: { paymentStatus: status } },
          parseAs: 'blob',
        }),
      );
      saveFile(blob, `subscriptions-${status.toLowerCase()}.csv`);
    },
  });
}

function saveFile(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.rel = 'noopener';
  document.body.append(link);
  link.click();
  link.remove();
  // The click has started the download; the object URL is no longer needed once this task ends.
  setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 0);
}
