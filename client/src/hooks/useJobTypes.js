import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api.js';
export function useJobTypes() {
    return useQuery({
        queryKey: ['job-types'],
        queryFn: () => api.get('/job-types').then(r => r.data.data),
        staleTime: 30000,
    });
}
export function useCreateJobType() {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: (payload) => api.post('/job-types', payload).then(r => r.data),
        onSuccess: () => qc.invalidateQueries({ queryKey: ['job-types'] }),
    });
}
export function useToggleJobType() {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: ({ id, isActive }) => api.patch(`/job-types/${id}`, { isActive }).then(r => r.data),
        onSuccess: () => qc.invalidateQueries({ queryKey: ['job-types'] }),
    });
}
