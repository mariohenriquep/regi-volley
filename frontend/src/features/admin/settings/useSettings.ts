import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { unwrap } from '@/api/errors';
import type { components } from '@/api/schema.gen';
import { useAuth } from '@/auth/context';
import { coachingKey, rosterKey } from '@/features/coaching/useCoaching';
import { sessionsKey } from '@/features/sessions/useWeek';
import { type Settings, toSettings } from './model';

export const settingsKey = ['association-settings'] as const;

/** The caller's association: details and rules (administrators only; anyone else gets the API's 403). */
export function useSettings() {
  const { api } = useAuth();
  return useQuery({
    queryKey: settingsKey,
    queryFn: async (): Promise<Settings | null> =>
      toSettings(await unwrap(api.GET('/api/v1/association'))),
  });
}

/**
 * Replaces the details and rules. The new rules change what the booking screens say (opening day, free-cancellation deadline),
 * so those are read again too.
 */
export function useSaveSettings() {
  const { api } = useAuth();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (body: components['schemas']['AssociationSettingsRequest']) =>
      toSettings(await unwrap(api.PUT('/api/v1/association', { body }))),
    onSettled: () => {
      for (const queryKey of [settingsKey, sessionsKey, coachingKey, rosterKey]) {
        void queryClient.invalidateQueries({ queryKey });
      }
    },
  });
}
