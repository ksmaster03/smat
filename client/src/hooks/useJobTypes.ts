import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api.js';

export interface JobType {
  id: string;
  code: string;
  name_th: string;
  name_en: string | null;
  requires_qt: boolean;
  auto_approve_under: number;
  is_active: boolean;
}

export function useJobTypes() {
  return useQuery({
    queryKey: ['job-types'],
    queryFn: () => api.get('/job-types').then(r => r.data.data as JobType[]),
    staleTime: 30_000,
  });
}

export function useCreateJobType() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: Omit<JobType, 'id'>) => api.post('/job-types', payload).then(r => r.data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['job-types'] }),
  });
}

export function useToggleJobType() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) =>
      api.patch(`/job-types/${id}`, { isActive }).then(r => r.data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['job-types'] }),
  });
}
