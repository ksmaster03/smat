import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api.js';

export interface ExtraItem {
  description: string;
  amount: number;
  reason: string;
}

export interface JobSummary {
  id: string;
  work_order_id: string;
  quotation_id: string;
  service_date: string;
  mileage_at_finish: number | null;
  subtotal: number;
  vat_amount: number;
  grand_total: number;
  extra_items_json: ExtraItem[];
  has_red_flag: boolean;
  payment_status: 'pending' | 'partial' | 'complete' | 'hold';
  notes: string | null;
  wo_number: string;
  plate: string;
  vehicle_brand: string;
  vehicle_model: string;
  center_name: string | null;
  center_code: string | null;
  created_by_name: string;
  created_at: string;
}

export function useJobSummary(woId: string | undefined) {
  return useQuery({
    queryKey: ['job-summary', woId],
    queryFn: () => api.get(`/job-summaries/by-wo/${woId}`).then(r => r.data.data as JobSummary | null),
    enabled: !!woId,
  });
}

export function useJobSummaryList(paymentFlag?: string) {
  return useQuery({
    queryKey: ['job-summaries', paymentFlag],
    queryFn: () => api.get('/job-summaries', { params: paymentFlag ? { paymentFlag } : {} }).then(r => r.data.data as JobSummary[]),
    staleTime: 15_000,
  });
}

export function useCreateJobSummary() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: {
      workOrderId: string;
      quotationId: string;
      mileageAtFinish?: number;
      serviceDate: string;
      extraItems?: ExtraItem[];
      notes?: string;
    }) => api.post('/job-summaries', payload).then(r => r.data.data),
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({ queryKey: ['job-summary', vars.workOrderId] });
      qc.invalidateQueries({ queryKey: ['work-orders'] });
    },
  });
}

export function useUpdatePaymentStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, paymentStatus, notes }: { id: string; paymentStatus: string; notes?: string }) =>
      api.patch(`/job-summaries/${id}/payment`, { paymentStatus, notes }).then(r => r.data.data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['job-summaries'] }),
  });
}
