import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api.js';

export interface QuotationItem {
  id: string;
  description: string;
  quantity: number;
  unit_price: number;
  total_price: number;
  is_within_master: boolean;
  ai_extracted: boolean;
  approved: boolean | null;
  master_part_id: string | null;
  sort_order: number;
}

export interface Quotation {
  id: string;
  work_order_id: string;
  status: 'pending' | 'approved' | 'partially_approved' | 'rejected' | 'resubmit';
  total_amount: number;
  vat_amount: number;
  grand_total: number;
  ai_confidence: number | null;
  submitted_by_name: string;
  reviewed_by_name: string | null;
  reviewed_at: string | null;
  rejection_reason: string | null;
  rejection_note: string | null;
  center_name: string | null;
  created_at: string;
  items: QuotationItem[];
}

export function useQuotations(workOrderId: string | undefined) {
  return useQuery({
    queryKey: ['quotations', workOrderId],
    queryFn: () => api.get('/quotations', { params: { workOrderId } }).then(r => r.data.data as Quotation[]),
    enabled: !!workOrderId,
  });
}

export function useInspectorQueue() {
  return useQuery({
    queryKey: ['quotations', 'queue'],
    queryFn: () => api.get('/quotations/queue').then(r => r.data.data),
    staleTime: 10_000,
    refetchInterval: 30_000,
  });
}

export function useSubmitQuotation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: {
      workOrderId: string;
      items: { description: string; quantity: number; unitPrice: number; masterPartId?: string; aiExtracted?: boolean }[];
      aiConfidence?: number;
      documentUrl?: string;
    }) => api.post('/quotations', payload).then(r => r.data.data),
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({ queryKey: ['quotations', vars.workOrderId] });
      qc.invalidateQueries({ queryKey: ['work-orders'] });
    },
  });
}

export interface RejectStat {
  center_id: string;
  center_name: string;
  total_reviewed: number;
  rejected: number;
  reject_rate: number;
  top_reason: string | null;
}

export interface InspectorHistoryItem {
  id: string;
  status: 'approved' | 'partially_approved' | 'rejected' | 'resubmit';
  grand_total: number;
  ai_confidence: number | null;
  reviewed_at: string | null;
  rejection_reason: string | null;
  rejection_note: string | null;
  wo_number: string;
  service_type: string;
  emergency_flag: boolean;
  plate: string;
  vehicle_brand: string;
  vehicle_model: string;
  customer_name: string;
  center_name: string | null;
  submitted_by_name: string;
  reviewed_by_name: string | null;
}

export function useInspectorHistory(params: {
  search?: string; from?: string; to?: string; status?: string; page?: number;
}) {
  return useQuery({
    queryKey: ['quotations', 'history', params],
    queryFn: () => api.get('/quotations/history', { params }).then(r => r.data.data as {
      items: InspectorHistoryItem[]; total: number; page: number; limit: number;
    }),
    staleTime: 30_000,
  });
}

export function useRejectStats() {
  return useQuery({
    queryKey: ['quotations', 'reject-stats'],
    queryFn: () => api.get('/quotations/reject-stats').then(r => r.data.data as RejectStat[]),
    staleTime: 60_000,
  });
}

export function useReviewQuotation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: {
      id: string;
      action: 'approved' | 'rejected' | 'partially_approved';
      rejectionReason?: string;
      rejectionNote?: string;
      approvedItemIds?: string[];
    }) => api.patch(`/quotations/${payload.id}/review`, payload).then(r => r.data.data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['quotations'] });
      qc.invalidateQueries({ queryKey: ['work-orders'] });
    },
  });
}
