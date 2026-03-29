import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api.js';
export function useApiKeys() {
    return useQuery({
        queryKey: ['api-keys'],
        queryFn: () => api.get('/api-keys').then(r => r.data.data),
        staleTime: 30000,
    });
}
export function useCreateApiKey() {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: (payload) => api.post('/api-keys', payload).then(r => r.data.data),
        onSuccess: () => qc.invalidateQueries({ queryKey: ['api-keys'] }),
    });
}
export function useRotateApiKey() {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: (id) => api.patch(`/api-keys/${id}/rotate`).then(r => r.data.data),
        onSuccess: () => qc.invalidateQueries({ queryKey: ['api-keys'] }),
    });
}
export function useToggleApiKey() {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: ({ id, isActive }) => api.patch(`/api-keys/${id}`, { isActive }).then(r => r.data),
        onSuccess: () => qc.invalidateQueries({ queryKey: ['api-keys'] }),
    });
}
