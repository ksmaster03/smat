import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api.js';

export interface AutoApproveConfig {
  enabled: boolean;
  mode: 'auto' | 'flag';
  threshold: number;
}

export function useAutoApproveConfig() {
  return useQuery({
    queryKey: ['system-config', 'auto_approve'],
    queryFn: () =>
      api.get('/system-config/auto_approve').then(r => r.data.data.value as AutoApproveConfig),
    staleTime: 60_000,
  });
}

export function useSaveAutoApproveConfig() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (value: AutoApproveConfig) =>
      api.put('/system-config/auto_approve', { value }).then(r => r.data.data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['system-config'] }),
  });
}
