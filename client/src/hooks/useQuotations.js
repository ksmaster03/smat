import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api.js';
export function useQuotations(workOrderId) {
    return useQuery({
        queryKey: ['quotations', workOrderId],
        queryFn: () => api.get('/quotations', { params: { workOrderId } }).then(r => r.data.data),
        enabled: !!workOrderId,
    });
}
export function useInspectorQueue() {
    return useQuery({
        queryKey: ['quotations', 'queue'],
        queryFn: () => api.get('/quotations/queue').then(r => r.data.data),
        staleTime: 10000,
        refetchInterval: 30000,
    });
}
export function useSubmitQuotation() {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: (payload) => api.post('/quotations', payload).then(r => r.data.data),
        onSuccess: (_data, vars) => {
            qc.invalidateQueries({ queryKey: ['quotations', vars.workOrderId] });
            qc.invalidateQueries({ queryKey: ['work-orders'] });
        },
    });
}
export function useRejectStats() {
    return useQuery({
        queryKey: ['quotations', 'reject-stats'],
        queryFn: () => api.get('/quotations/reject-stats').then(r => r.data.data),
        staleTime: 60000,
    });
}
export function useReviewQuotation() {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: (payload) => api.patch(`/quotations/${payload.id}/review`, payload).then(r => r.data.data),
        onSuccess: () => {
            qc.invalidateQueries({ queryKey: ['quotations'] });
            qc.invalidateQueries({ queryKey: ['work-orders'] });
        },
    });
}
