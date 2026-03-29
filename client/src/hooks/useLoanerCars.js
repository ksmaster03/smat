import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api.js';
export function useLoanerCars() {
    return useQuery({
        queryKey: ['loaner-cars'],
        queryFn: () => api.get('/loaner-cars').then(r => r.data.data),
        staleTime: 15000,
    });
}
export function useLoanerAssignments() {
    return useQuery({
        queryKey: ['loaner-assignments'],
        queryFn: () => api.get('/loaner-cars/assignments').then(r => r.data.data),
        staleTime: 15000,
        refetchInterval: 60000,
    });
}
export function useAssignLoaner() {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: (payload) => api.post('/loaner-cars/assign', payload).then(r => r.data.data),
        onSuccess: () => {
            qc.invalidateQueries({ queryKey: ['loaner-cars'] });
            qc.invalidateQueries({ queryKey: ['loaner-assignments'] });
        },
    });
}
export function useReturnLoaner() {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: (assignmentId) => api.patch(`/loaner-cars/assignments/${assignmentId}/return`).then(r => r.data.data),
        onSuccess: () => {
            qc.invalidateQueries({ queryKey: ['loaner-cars'] });
            qc.invalidateQueries({ queryKey: ['loaner-assignments'] });
        },
    });
}
