import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { StaffNotificationRow } from '@/lib/database.types';
import { getSupabase, unwrap } from '@/lib/supabase';

export function useNotifications(enabled: boolean) {
  return useQuery({
    queryKey: ['staff-notifications'],
    enabled,
    refetchInterval: 60_000,
    retry: false,
    queryFn: async (): Promise<StaffNotificationRow[]> => {
      const { data, error } = await getSupabase()
        .from('staff_notifications')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(20);
      if (error) {
        // Gracefully tolerate pre-migration DB where staff_notifications does not exist yet
        if (error.code === '42P01' || error.message?.includes('staff_notifications')) return [];
        throw error;
      }
      return (data ?? []) as StaffNotificationRow[];
    },
  });
}

export function useMarkNotificationsRead() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async (ids: string[]) => {
      if (ids.length === 0) return;
      unwrap(
        await getSupabase()
          .from('staff_notifications')
          .update({ read_at: new Date().toISOString() })
          .in('id', ids),
      );
    },
    onSuccess: () => void client.invalidateQueries({ queryKey: ['staff-notifications'] }),
  });
}
