import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api.js';
export function useWaitingParts() {
    return useQuery({
        queryKey: ['waiting-parts'],
        queryFn: () => api.get('/waiting-parts').then(r => r.data.data),
        staleTime: 30000,
        refetchInterval: 60000,
    });
}
export function useInspectorConfirmPart() {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: (id) => api.patch(`/waiting-parts/${id}/inspector-confirm`).then(r => r.data.data),
        onSuccess: () => qc.invalidateQueries({ queryKey: ['waiting-parts'] }),
    });
}
