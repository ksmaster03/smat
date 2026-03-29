import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api.js';

export interface IpWhitelistEntry {
  id: string;
  ip_cidr: string;
  label: string;
  is_active: boolean;
  created_at: string;
}

export interface RateLimitConfig {
  max_requests: number;
  window_seconds: number;
  block_duration_seconds: number;
}

export function useIpWhitelist() {
  return useQuery({
    queryKey: ['security', 'ip-whitelist'],
    queryFn: () => api.get('/security/ip-whitelist').then(r => r.data.data as IpWhitelistEntry[]),
    staleTime: 30_000,
  });
}

export function useRateLimitConfig() {
  return useQuery({
    queryKey: ['security', 'rate-limit'],
    queryFn: () => api.get('/security/rate-limit').then(r => r.data.data as RateLimitConfig),
    staleTime: 60_000,
  });
}

export function useAddIpWhitelist() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: { ipCidr: string; label: string }) =>
      api.post('/security/ip-whitelist', payload).then(r => r.data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['security'] }),
  });
}

export function useRemoveIpWhitelist() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.delete(`/security/ip-whitelist/${id}`).then(r => r.data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['security'] }),
  });
}

export function useSaveRateLimit() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: RateLimitConfig) => api.patch('/security/rate-limit', payload).then(r => r.data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['security'] }),
  });
}
