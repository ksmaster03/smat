import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/api.js';
export function useBadges() {
    return useQuery({
        queryKey: ['badges'],
        queryFn: () => api.get('/badges').then(r => r.data.data),
        staleTime: 20000,
        refetchInterval: 30000, // poll every 30s
    });
}
