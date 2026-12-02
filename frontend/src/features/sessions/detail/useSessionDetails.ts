import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { unwrap } from '@/api/errors';
import { useAuth } from '@/auth/context';
import { type SessionDetails, type SessionNote, toNote, toSessionDetails } from './model';

export const sessionDetailsKey = ['sessionDetails'] as const;

/** One session as the member opens it: the coach, who is coming, the note. */
export function useSessionDetails(sessionId: string) {
  const { api } = useAuth();
  return useQuery({
    queryKey: [...sessionDetailsKey, sessionId],
    queryFn: async (): Promise<SessionDetails | null> =>
      toSessionDetails(
        await unwrap(api.GET('/api/v1/sessions/{sessionId}', { params: { path: { sessionId } } })),
      ),
  });
}

/** Writes (or rewrites) the note; the page is read again afterwards, also after a refusal. */
export function useWriteNote(sessionId: string) {
  const { api } = useAuth();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (text: string): Promise<SessionNote | undefined> =>
      toNote(
        await unwrap(
          api.PUT('/api/v1/sessions/{sessionId}/note', {
            params: { path: { sessionId } },
            body: { text },
          }),
        ),
      ),
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: [...sessionDetailsKey, sessionId] });
    },
  });
}

export function useRemoveNote(sessionId: string) {
  const { api } = useAuth();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (): Promise<void> => {
      await unwrap(
        api.DELETE('/api/v1/sessions/{sessionId}/note', { params: { path: { sessionId } } }),
      );
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: [...sessionDetailsKey, sessionId] });
    },
  });
}
