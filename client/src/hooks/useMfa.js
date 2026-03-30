import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api.js';
export function useMfaStatus() {
    return useQuery({
        queryKey: ['mfa', 'status'],
        queryFn: () => api.get('/mfa/status').then(r => r.data.data),
        staleTime: 60000,
    });
}
export function useMfaSetup() {
    return useMutation({
        mutationFn: () => api.post('/mfa/setup').then(r => r.data.data),
    });
}
export function useMfaEnable() {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: (token) => api.post('/mfa/enable', { token }).then(r => r.data),
        onSuccess: () => qc.invalidateQueries({ queryKey: ['mfa'] }),
    });
}
export function useMfaDisable() {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: (password) => api.post('/mfa/disable', { password }).then(r => r.data),
        onSuccess: () => qc.invalidateQueries({ queryKey: ['mfa'] }),
    });
}
