import { useQuery } from '@tanstack/react-query';
import { unwrap } from '@/api/errors';
import { useAuth } from '@/auth/context';
import { type EventView, toEvents } from './model';

export interface EventFilters {
  from?: string;
  to?: string;
  district?: string;
  association?: string;
}

export const publicEventsKey = ['public-events'] as const;

/** The public list of events (US-26): open to anyone, so it goes through the client without a bearer token. */
export function usePublicEvents(filters: EventFilters) {
  const { publicApi } = useAuth();
  const query = Object.fromEntries(
    Object.entries(filters).filter(([, value]) => typeof value === 'string' && value !== ''),
  );
  return useQuery({
    queryKey: [...publicEventsKey, query],
    queryFn: async (): Promise<EventView[]> =>
      toEvents(await unwrap(publicApi.GET('/api/v1/public/events', { params: { query } }))),
  });
}
