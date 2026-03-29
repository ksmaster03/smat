import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api.js';
export function useIpWhitelist() {
    return useQuery({
        queryKey: ['security', 'ip-whitelist'],
        queryFn: () => api.get('/security/ip-whitelist').then(r => r.data.data),
        staleTime: 30000,
    });
}
export function useRateLimitConfig() {
    return useQuery({
        queryKey: ['security', 'rate-limit'],
        queryFn: () => api.get('/security/rate-limit').then(r => r.data.data),
        staleTime: 60000,
    });
}
export function useAddIpWhitelist() {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: (payload) => api.post('/security/ip-whitelist', payload).then(r => r.data),
        onSuccess: () => qc.invalidateQueries({ queryKey: ['security'] }),
    });
}
export function useRemoveIpWhitelist() {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: (id) => api.delete(`/security/ip-whitelist/${id}`).then(r => r.data),
        onSuccess: () => qc.invalidateQueries({ queryKey: ['security'] }),
    });
}
export function useSaveRateLimit() {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: (payload) => api.patch('/security/rate-limit', payload).then(r => r.data),
        onSuccess: () => qc.invalidateQueries({ queryKey: ['security'] }),
    });
}
