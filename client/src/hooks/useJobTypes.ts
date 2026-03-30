import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api.js';

export interface JobType {
  id: string;
  code: string;
  name_th: string;
  name_en: string | null;
  category: 'General' | 'Emergency' | 'Periodic' | 'Claim';
  symptoms: string | null;
  avg_amount: number | null;
  requires_qt: 'always' | 'above_5000' | 'never';
  is_active: boolean;
}

export function useJobTypes(activeOnly = true) {
  return useQuery({
    queryKey: ['job-types', activeOnly],
    queryFn: () => api.get('/job-types', { params: { all: activeOnly ? undefined : '1' } })
      .then(r => r.data.data as JobType[]),
    staleTime: 60_000,
  });
}

export function useCreateJobType() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: {
      code: string; nameTh: string; nameEn?: string;
      category: string; symptoms?: string;
      avgAmount?: number; requiresQt: string;
    }) => api.post('/job-types', payload).then(r => r.data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['job-types'] }),
  });
}

export function useUpdateJobType() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...payload }: {
      id: string; nameTh?: string; nameEn?: string;
      category?: string; symptoms?: string;
      avgAmount?: number; requiresQt?: string; isActive?: boolean;
    }) => api.patch(`/job-types/${id}`, payload).then(r => r.data),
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
