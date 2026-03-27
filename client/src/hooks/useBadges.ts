import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/api.js';

export interface BadgeCounts {
  unread_messages: number;
  // CS
  wo_inbox?: number;
  // Service Center
  pending_qt?: number;
  waiting_parts?: number;
  // Inspector
  pending_review?: number;
}

export function useBadges() {
  return useQuery({
    queryKey: ['badges'],
    queryFn: () => api.get('/badges').then(r => r.data.data as BadgeCounts),
    staleTime: 20_000,
    refetchInterval: 30_000, // poll every 30s
  });
}
