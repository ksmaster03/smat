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
  qt_type: 'quotation' | 'summary';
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
      qtType?: 'quotation' | 'summary';
    }) => api.post('/quotations', payload).then(r => r.data.data),
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({ queryKey: ['quotations', vars.workOrderId] });
      qc.invalidateQueries({ queryKey: ['work-orders'] });
      qc.invalidateQueries({ queryKey: ['badges'] });
    },
  });
}

export function useSubmitUrgentQuotation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: {
      plate: string;
      plateProvince?: string;
      jobTypeId: string;
      items: { description: string; quantity: number; unitPrice: number; masterPartId?: string; aiExtracted?: boolean; sortOrder?: number }[];
      aiConfidence?: number;
      documentUrl?: string;
    }) => api.post('/quotations/urgent', payload).then(r => r.data.data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['work-orders'] });
      qc.invalidateQueries({ queryKey: ['quotations'] });
      qc.invalidateQueries({ queryKey: ['badges'] });
    },
  });
}

export interface RejectStat {
  center_id: string;
  center_name: string;
  total_reviewed: number | string;
  rejected: number | string;
  reject_rate: number | string;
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
      eSigned?: boolean;
    }) => api.patch(`/quotations/${payload.id}/review`, payload).then(r => r.data.data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['quotations'] });
      qc.invalidateQueries({ queryKey: ['work-orders'] });
    },
  });
}

export interface QuotationDetail extends Quotation {
  qt_type: 'quotation' | 'summary';
  is_urgent: boolean;
  wo_id: string;
  job_type_id: string | null;
  wo_number: string;
  service_type: string;
  emergency_flag: boolean;
  wo_description: string | null;
  plate: string;
  vehicle_brand: string;
  vehicle_model: string;
  vehicle_year: number | null;
  vehicle_color: string | null;
  customer_name: string | null;
  customer_phone: string | null;
  center_name: string | null;
  center_brand: string | null;
  submitted_by_name: string;
  reviewed_by_name: string | null;
  document_url: string | null;
  document_name: string | null;
  e_signed_doc_url: string | null;
  e_signed_by_name: string | null;
  e_signed_at: string | null;
}

export interface PlateHistoryItem {
  id: string;
  status: string;
  grand_total: number;
  reviewed_at: string | null;
  rejection_reason: string | null;
  wo_number: string;
  service_type: string;
}

export function usePlateHistory(plate: string | undefined, excludeId: string | undefined) {
  return useQuery({
    queryKey: ['quotations', 'plate-history', plate, excludeId],
    queryFn: () => api.get('/quotations/plate-history', { params: { plate, excludeId } })
      .then(r => r.data.data as PlateHistoryItem[]),
    enabled: !!plate,
    staleTime: 60_000,
  });
}

export function useQuotationDetail(id: string | undefined) {
  return useQuery({
    queryKey: ['quotation-detail', id],
    queryFn: () => api.get(`/quotations/${id}`).then(r => r.data.data as QuotationDetail),
    enabled: !!id,
  });
}

// ── Draft hooks ───────────────────────────────────────────────────────────────

export interface QtDraftItem {
  id: string;
  qt_number: string;
  qt_type: 'quotation' | 'summary';
  is_urgent: boolean;
  grand_total: number;
  document_url: string | null;
  work_order_id: string;
  job_type_id: string | null;
  updated_at: string;
  wo_number: string;
  plate: string;
  customer_name: string;
}

export function useMyQtDrafts() {
  return useQuery({
    queryKey: ['qt-drafts'],
    queryFn: () => api.get('/quotations/my-drafts').then(r => r.data.data as QtDraftItem[]),
    staleTime: 15_000,
  });
}

export function useSaveQtDraft() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: {
      workOrderId: string;
      items: { description: string; quantity: number; unitPrice: number; aiExtracted?: boolean; sortOrder?: number }[];
      aiConfidence?: number;
      documentUrl?: string;
      qtType?: 'quotation' | 'summary';
    }) => api.post('/quotations/draft', payload).then(r => r.data.data as { id: string; qtNumber: string; grandTotal: number }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['qt-drafts'] }),
  });
}

export function useSubmitQtDraft() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.post(`/quotations/${id}/submit`).then(r => r.data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['qt-drafts'] });
      qc.invalidateQueries({ queryKey: ['quotations'] });
      qc.invalidateQueries({ queryKey: ['work-orders'] });
      qc.invalidateQueries({ queryKey: ['badges'] });
    },
  });
}

export function useDeleteQtDraft() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.delete(`/quotations/${id}/draft`).then(r => r.data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['qt-drafts'] }),
  });
}

export function useSaveUrgentQtDraft() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: {
      plate: string;
      plateProvince?: string;
      jobTypeId: string;
      items: { description: string; quantity: number; unitPrice: number; aiExtracted?: boolean; sortOrder?: number }[];
      aiConfidence?: number;
      documentUrl?: string;
      draftId?: string;
    }) => api.post('/quotations/urgent-draft', payload).then(r => r.data.data as {
      id: string; qtNumber: string; woId: string; woNumber: string; plate: string; grandTotal: number;
    }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['qt-drafts'] }),
  });
}

export function useSeedDemo() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => api.post('/quotations/seed-demo').then(r => r.data.data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['quotations'] });
      qc.invalidateQueries({ queryKey: ['badges'] });
    },
  });
}
