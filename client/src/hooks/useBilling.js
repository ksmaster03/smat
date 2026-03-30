import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api.js';
export function useBillingList(flag) {
    return useQuery({
        queryKey: ['billing', flag],
        queryFn: () => api.get('/billing', { params: flag ? { flag } : {} }).then(r => r.data.data),
        staleTime: 15000,
    });
}
export function useBillingByWo(woId) {
    return useQuery({
        queryKey: ['billing-wo', woId],
        queryFn: () => api.get(`/billing/by-wo/${woId}`).then(r => r.data.data),
        enabled: !!woId,
    });
}
export function useApprovedQtForBilling(woId) {
    return useQuery({
        queryKey: ['billing-approved-qt', woId],
        queryFn: () => api.get('/billing/approved-qt', { params: { woId } }).then(r => r.data.data),
        enabled: !!woId,
        staleTime: 30000,
    });
}
export function useCreateBilling() {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: (payload) => api.post('/billing', payload).then(r => r.data.data),
        onSuccess: () => qc.invalidateQueries({ queryKey: ['billing'] }),
    });
}
export function useMarkPaid() {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: (id) => api.patch(`/billing/${id}/pay`).then(r => r.data.data),
        onSuccess: () => qc.invalidateQueries({ queryKey: ['billing'] }),
    });
}
