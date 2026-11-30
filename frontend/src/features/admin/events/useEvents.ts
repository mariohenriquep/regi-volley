import { useQuery } from '@tanstack/react-query';
import { unwrap } from '@/api/errors';
import type { components } from '@/api/schema.gen';
import { useAuth } from '@/auth/context';
import { type EventView, toEvents } from '@/features/events/model';
import { publicEventsKey } from '@/features/events/usePublicEvents';
import { useSetupMutation } from '../setup/useSetupMutation';

type Schemas = components['schemas'];

export const eventsKey = ['events'] as const;

/** Every event of the association, past ones included, soonest first. */
export function useEvents() {
  const { api } = useAuth();
  return useQuery({
    queryKey: eventsKey,
    queryFn: async (): Promise<EventView[]> => toEvents(await unwrap(api.GET('/api/v1/events'))),
  });
}

/** The public list shows the association's events too, so it is read again after any change. */
const REFRESH = [eventsKey, publicEventsKey] as const;

/** Publishes an event (`id` null) or replaces what the one with `id` says. */
export function useSaveEvent() {
  return useSetupMutation(
    async (
      api,
      { id, body }: { id: string | null; body: Schemas['EventRequest'] },
    ): Promise<void> => {
      await unwrap(
        id === null
          ? api.POST('/api/v1/events', { body })
          : api.PUT('/api/v1/events/{eventId}', { params: { path: { eventId: id } }, body }),
      );
    },
    REFRESH,
  );
}

export function useCancelEvent() {
  return useSetupMutation(async (api, eventId: string): Promise<void> => {
    await unwrap(
      api.POST('/api/v1/events/{eventId}/cancellation', { params: { path: { eventId } } }),
    );
  }, REFRESH);
}
