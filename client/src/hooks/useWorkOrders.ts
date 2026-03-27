import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api.js';

export interface WoListItem {
  id: string;
  wo_number: string;
  status: string;
  service_type: string;
  emergency_flag: boolean;
  scheduled_date: string | null;
  created_at: string;
  plate: string;
  vehicle_brand: string;
  vehicle_model: string;
  customer_name: string;
  center_name: string | null;
  center_brand: string | null;
  qt_count: number;
  qt_status: string | null;
}

export interface WoDetail extends WoListItem {
  vehicle_year: number | null;
  color: string | null;
  customer_phone: string | null;
  contract_number: string | null;
  plate_province: string;
  center_phone: string | null;
  center_email: string | null;
  center_tier: string | null;
  cs_name: string | null;
  inspector_name: string | null;
  service_start_at: string | null;
  service_finish_at: string | null;
  description: string | null;
}

export interface WoListParams {
  status?: string;
  search?: string;
  page?: number;
  limit?: number;
  from?: string;
  to?: string;
}

export function useWorkOrders(params: WoListParams = {}) {
  return useQuery({
    queryKey: ['work-orders', params],
    queryFn: () => api.get('/work-orders', { params }).then(r => r.data.data as { items: WoListItem[]; total: number; page: number; limit: number }),
    staleTime: 15_000,
  });
}

export function useWorkOrder(id: string | undefined) {
  return useQuery({
    queryKey: ['work-orders', id],
    queryFn: () => api.get(`/work-orders/${id}`).then(r => r.data.data as WoDetail),
    enabled: !!id,
  });
}

export function useUpdateWoStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status, note }: { id: string; status: string; note?: string }) =>
      api.patch(`/work-orders/${id}/status`, { status, note }).then(r => r.data.data),
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({ queryKey: ['work-orders'] });
      qc.invalidateQueries({ queryKey: ['work-orders', vars.id] });
    },
  });
}

export function useCreateWorkOrder() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: Record<string, unknown>) =>
      api.post('/work-orders', payload).then(r => r.data.data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['work-orders'] }),
  });
}
