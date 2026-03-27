import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api.js';
export function useWorkOrders(params = {}) {
    return useQuery({
        queryKey: ['work-orders', params],
        queryFn: () => api.get('/work-orders', { params }).then(r => r.data.data),
        staleTime: 15000,
    });
}
export function useWorkOrder(id) {
    return useQuery({
        queryKey: ['work-orders', id],
        queryFn: () => api.get(`/work-orders/${id}`).then(r => r.data.data),
        enabled: !!id,
    });
}
export function useUpdateWoStatus() {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: ({ id, status, note }) => api.patch(`/work-orders/${id}/status`, { status, note }).then(r => r.data.data),
        onSuccess: (_data, vars) => {
            qc.invalidateQueries({ queryKey: ['work-orders'] });
            qc.invalidateQueries({ queryKey: ['work-orders', vars.id] });
        },
    });
}
export function useCreateWorkOrder() {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: (payload) => api.post('/work-orders', payload).then(r => r.data.data),
        onSuccess: () => qc.invalidateQueries({ queryKey: ['work-orders'] }),
    });
}
