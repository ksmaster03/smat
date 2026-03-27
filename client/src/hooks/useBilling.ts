import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api.js';

export interface BillingRecord {
  id: string;
  work_order_id: string;
  job_summary_id: string | null;
  invoice_number: string;
  billing_date: string;
  amount_excl_vat: number;
  vat_amount: number;
  total_incl_vat: number;
  billone_ref: string | null;
  payment_flag: 'green' | 'yellow' | 'red';
  flag_reason: string | null;
  paid_at: string | null;
  notes: string | null;
  wo_number: string;
  plate: string;
  customer_name: string;
  center_name: string | null;
  created_at: string;
}

export function useBillingList(flag?: string) {
  return useQuery({
    queryKey: ['billing', flag],
    queryFn: () => api.get('/billing', { params: flag ? { flag } : {} }).then(r => r.data.data as BillingRecord[]),
    staleTime: 15_000,
  });
}

export function useBillingByWo(woId: string | undefined) {
  return useQuery({
    queryKey: ['billing-wo', woId],
    queryFn: () => api.get(`/billing/by-wo/${woId}`).then(r => r.data.data as BillingRecord[]),
    enabled: !!woId,
  });
}

export function useCreateBilling() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: {
      workOrderId: string;
      jobSummaryId?: string;
      invoiceNumber: string;
      billingDate: string;
      amountExclVat: number;
      vatAmount: number;
      totalInclVat: number;
      billoneRef?: string;
      notes?: string;
    }) => api.post('/billing', payload).then(r => r.data.data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['billing'] }),
  });
}

export function useMarkPaid() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.patch(`/billing/${id}/pay`).then(r => r.data.data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['billing'] }),
  });
}
