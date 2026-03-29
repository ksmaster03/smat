import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api.js';

export interface AiConfig {
  model: string;
  temperature: number;
  confidence_threshold: number;
  system_prompt: string;
  extraction_prompt: string;
  max_tokens: number;
}

export function useAiConfig() {
  return useQuery({
    queryKey: ['ai-config'],
    queryFn: () => api.get('/ai-config').then(r => r.data.data as AiConfig),
    staleTime: 60_000,
  });
}

export function useSaveAiConfig() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: Partial<AiConfig>) => api.patch('/ai-config', payload).then(r => r.data.data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['ai-config'] }),
  });
}
