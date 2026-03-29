import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api.js';
export function useAiConfig() {
    return useQuery({
        queryKey: ['ai-config'],
        queryFn: () => api.get('/ai-config').then(r => r.data.data),
        staleTime: 60000,
    });
}
export function useSaveAiConfig() {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: (payload) => api.patch('/ai-config', payload).then(r => r.data.data),
        onSuccess: () => qc.invalidateQueries({ queryKey: ['ai-config'] }),
    });
}
