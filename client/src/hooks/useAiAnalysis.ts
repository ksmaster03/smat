import { useMutation } from '@tanstack/react-query';
import { api } from '../lib/api.js';

export interface AiExtractedItem {
  description: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
  masterPartId?: string;
  aiExtracted: boolean;
}

export interface AiAnalysisResult {
  items: AiExtractedItem[];
  confidence: number;
  rawText: string;
  warnings: string[];
  fileUrl?: string;
  subtotal: number | null;
  vatAmount: number | null;
  grandTotal: number | null;
  calculatedTotal: number;
  totalMatches: boolean | null;
}

export const useAnalyzeQuotation = () =>
  useMutation({
    mutationFn: (file: File) => {
      const fd = new FormData();
      fd.append('file', file);
      return api
        .post<{ data: AiAnalysisResult }>('/ai/analyze-quotation', fd, {
          headers: { 'Content-Type': 'multipart/form-data' },
        })
        .then((r) => r.data.data);
    },
  });
