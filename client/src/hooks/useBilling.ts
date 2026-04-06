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

export interface ApprovedQtForBilling {
  id: string;
  status: string;
  grand_total: number;
  total_amount: number;
  vat_amount: number;
  items: {
    id: string;
    description: string;
    quantity: number;
    unit_price: number;
    total_price: number;
    sort_order: number;
  }[];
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

export function useApprovedQtForBilling(woId: string | undefined) {
  return useQuery({
    queryKey: ['billing-approved-qt', woId],
    queryFn: () => api.get('/billing/approved-qt', { params: { woId } }).then(r => r.data.data as ApprovedQtForBilling | null),
    enabled: !!woId,
    staleTime: 30_000,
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
      qtId?: string;
      invoiceItems?: {
        description: string;
        quantity: number;
        unitPrice: number;
        totalPrice: number;
      }[];
      documentUrl?: string;
    }) => api.post('/billing', payload).then(r => r.data.data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['billing'] }),
  });
}

// ── Draft hooks ───────────────────────────────────────────────────────────────

export interface BillingDraftItem {
  id: string;
  invoice_number: string;
  doc_status: string;
  total_incl_vat: number;
  billing_date: string;
  work_order_id: string;
  updated_at: string;
  notes: string | null;
  wo_number: string;
  plate: string;
  customer_name: string;
}

export function useMyBillingDrafts() {
  return useQuery({
    queryKey: ['billing-drafts'],
    queryFn: () => api.get('/billing/my-drafts').then(r => r.data.data as BillingDraftItem[]),
    staleTime: 15_000,
  });
}

export function useSaveBillingDraft() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: {
      workOrderId: string;
      billingDate: string;
      amountExclVat: number;
      vatAmount: number;
      totalInclVat: number;
      billoneRef?: string;
      notes?: string;
      qtId?: string;
      invoiceItems?: { description: string; quantity: number; unitPrice: number; totalPrice: number }[];
      documentUrl?: string;
    }) => api.post('/billing/draft', payload).then(r => r.data.data as { id: string; invoiceNumber: string }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['billing-drafts'] }),
  });
}

export function useSubmitBillingDraft() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.post(`/billing/${id}/submit`).then(r => r.data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['billing-drafts'] });
      qc.invalidateQueries({ queryKey: ['billing'] });
      qc.invalidateQueries({ queryKey: ['work-orders'] });
    },
  });
}

export function useDeleteBillingDraft() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.delete(`/billing/${id}/draft`).then(r => r.data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['billing-drafts'] }),
  });
}

export function useMarkPaid() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.patch(`/billing/${id}/pay`).then(r => r.data.data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['billing'] }),
  });
}
