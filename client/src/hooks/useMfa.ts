import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api.js';

export function useMfaStatus() {
  return useQuery({
    queryKey: ['mfa', 'status'],
    queryFn: () => api.get('/mfa/status').then(r => r.data.data as { mfa_enabled: boolean }),
    staleTime: 60_000,
  });
}

export function useMfaSetup() {
  return useMutation({
    mutationFn: () => api.post('/mfa/setup').then(r => r.data.data as {
      secret: string; qrDataUrl: string; otpauth: string;
    }),
  });
}

export function useMfaEnable() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (token: string) => api.post('/mfa/enable', { token }).then(r => r.data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['mfa'] }),
  });
}

export function useMfaDisable() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (password: string) => api.post('/mfa/disable', { password }).then(r => r.data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['mfa'] }),
  });
}
