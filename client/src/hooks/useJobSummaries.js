import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api.js';
export function useJobSummary(woId) {
    return useQuery({
        queryKey: ['job-summary', woId],
        queryFn: () => api.get(`/job-summaries/by-wo/${woId}`).then(r => r.data.data),
        enabled: !!woId,
    });
}
export function useJobSummaryList(paymentFlag) {
    return useQuery({
        queryKey: ['job-summaries', paymentFlag],
        queryFn: () => api.get('/job-summaries', { params: paymentFlag ? { paymentFlag } : {} }).then(r => r.data.data),
        staleTime: 15000,
    });
}
export function useCreateJobSummary() {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: (payload) => api.post('/job-summaries', payload).then(r => r.data.data),
        onSuccess: (_data, vars) => {
            qc.invalidateQueries({ queryKey: ['job-summary', vars.workOrderId] });
            qc.invalidateQueries({ queryKey: ['work-orders'] });
        },
    });
}
export function useUpdatePaymentStatus() {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: ({ id, paymentStatus, notes }) => api.patch(`/job-summaries/${id}/payment`, { paymentStatus, notes }).then(r => r.data.data),
        onSuccess: () => qc.invalidateQueries({ queryKey: ['job-summaries'] }),
    });
}
