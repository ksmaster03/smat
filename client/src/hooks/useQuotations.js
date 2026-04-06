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
            qc.invalidateQueries({ queryKey: ['badges'] });
        },
    });
}
export function useSubmitUrgentQuotation() {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: (payload) => api.post('/quotations/urgent', payload).then(r => r.data.data),
        onSuccess: () => {
            qc.invalidateQueries({ queryKey: ['work-orders'] });
            qc.invalidateQueries({ queryKey: ['quotations'] });
            qc.invalidateQueries({ queryKey: ['badges'] });
        },
    });
}
export function useInspectorHistory(params) {
    return useQuery({
        queryKey: ['quotations', 'history', params],
        queryFn: () => api.get('/quotations/history', { params }).then(r => r.data.data),
        staleTime: 30000,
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
export function usePlateHistory(plate, excludeId) {
    return useQuery({
        queryKey: ['quotations', 'plate-history', plate, excludeId],
        queryFn: () => api.get('/quotations/plate-history', { params: { plate, excludeId } })
            .then(r => r.data.data),
        enabled: !!plate,
        staleTime: 60000,
    });
}
export function useQuotationDetail(id) {
    return useQuery({
        queryKey: ['quotation-detail', id],
        queryFn: () => api.get(`/quotations/${id}`).then(r => r.data.data),
        enabled: !!id,
    });
}
export function useMyQtDrafts() {
    return useQuery({
        queryKey: ['qt-drafts'],
        queryFn: () => api.get('/quotations/my-drafts').then(r => r.data.data),
        staleTime: 15000,
    });
}
export function useSaveQtDraft() {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: (payload) => api.post('/quotations/draft', payload).then(r => r.data.data),
        onSuccess: () => qc.invalidateQueries({ queryKey: ['qt-drafts'] }),
    });
}
export function useSubmitQtDraft() {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: (id) => api.post(`/quotations/${id}/submit`).then(r => r.data),
        onSuccess: () => {
            qc.invalidateQueries({ queryKey: ['qt-drafts'] });
            qc.invalidateQueries({ queryKey: ['quotations'] });
            qc.invalidateQueries({ queryKey: ['work-orders'] });
            qc.invalidateQueries({ queryKey: ['badges'] });
        },
    });
}
export function useDeleteQtDraft() {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: (id) => api.delete(`/quotations/${id}/draft`).then(r => r.data),
        onSuccess: () => qc.invalidateQueries({ queryKey: ['qt-drafts'] }),
    });
}
export function useSaveUrgentQtDraft() {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: (payload) => api.post('/quotations/urgent-draft', payload).then(r => r.data.data),
        onSuccess: () => qc.invalidateQueries({ queryKey: ['qt-drafts'] }),
    });
}
export function useSeedDemo() {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: () => api.post('/quotations/seed-demo').then(r => r.data.data),
        onSuccess: () => {
            qc.invalidateQueries({ queryKey: ['quotations'] });
            qc.invalidateQueries({ queryKey: ['badges'] });
        },
    });
}
