import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api.js';

export interface WaitingPartItem {
  id: string;
  work_order_id: string;
  wo_number: string;
  plate: string;
  vehicle_brand: string;
  center_name: string | null;
  part_number: string | null;
  part_description: string;
  waiting_since: string;
  expected_receipt: string | null;
  notes: string | null;
  inspector_confirmed_at: string | null;
  inspector_id: string | null;
  resolved_at: string | null;
  reported_by_name: string;
  created_at: string;
}

export function useWaitingParts() {
  return useQuery({
    queryKey: ['waiting-parts'],
    queryFn: () => api.get('/waiting-parts').then(r => r.data.data as WaitingPartItem[]),
    staleTime: 30_000,
    refetchInterval: 60_000,
  });
}

export function useInspectorConfirmPart() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      api.patch(`/waiting-parts/${id}/inspector-confirm`).then(r => r.data.data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['waiting-parts'] }),
  });
}
