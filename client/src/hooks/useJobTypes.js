import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api.js';
export function useJobTypes(activeOnly = true) {
    return useQuery({
        queryKey: ['job-types', activeOnly],
        queryFn: () => api.get('/job-types', { params: { all: activeOnly ? undefined : '1' } })
            .then(r => r.data.data),
        staleTime: 60000,
    });
}
export function useCreateJobType() {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: (payload) => api.post('/job-types', payload).then(r => r.data),
        onSuccess: () => qc.invalidateQueries({ queryKey: ['job-types'] }),
    });
}
export function useUpdateJobType() {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: ({ id, ...payload }) => api.patch(`/job-types/${id}`, payload).then(r => r.data),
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
