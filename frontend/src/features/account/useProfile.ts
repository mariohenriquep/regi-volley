import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { unwrap } from '@/api/errors';
import { useAuth } from '@/auth/context';
import { saveFile } from '@/lib/download';
import { membersKey } from '@/features/admin/members/useMembers';

export const profileKey = ['profile'] as const;

export interface Profile {
  name: string;
  email: string;
  phone: string;
}

/** The signed-in member's own contact details (`GET /me/profile`). */
export function useProfile() {
  const { api } = useAuth();
  return useQuery({
    queryKey: profileKey,
    queryFn: async (): Promise<Profile> => {
      const data = await unwrap(api.GET('/api/v1/me/profile'));
      return { name: data.name ?? '', email: data.email ?? '', phone: data.phone ?? '' };
    },
  });
}

/** Saves the corrected name and phone; an administrator's member list shows the new name too. */
export function useSaveProfile() {
  const { api } = useAuth();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: { name: string; phone: string }) =>
      unwrap(api.PUT('/api/v1/me/profile', { body })),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: profileKey }),
        queryClient.invalidateQueries({ queryKey: membersKey }),
      ]);
    },
  });
}

/** RGPD access: the API's JSON file of everything held about the caller, saved as is. */
export function useDataExport() {
  const { api } = useAuth();
  return useMutation({
    mutationFn: async () => {
      const blob = await unwrap(api.GET('/api/v1/me/data-export', { parseAs: 'blob' }));
      saveFile(blob, 'regivolley-my-data.json');
    },
  });
}
