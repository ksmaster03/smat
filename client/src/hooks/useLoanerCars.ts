import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api.js';

export interface LoanerCar {
  id: string;
  plate: string;
  brand: string;
  model: string;
  is_available: boolean;
}

export interface LoanerAssignment {
  id: string;
  loaner_car_id: string;
  work_order_id: string;
  wo_number: string;
  customer_name: string;
  loaner_plate: string;
  loaner_brand: string;
  start_date: string;
  end_date: string | null;
  days_out: number;
  status: 'active' | 'returned';
}

export function useLoanerCars() {
  return useQuery({
    queryKey: ['loaner-cars'],
    queryFn: () => api.get('/loaner-cars').then(r => r.data.data as LoanerCar[]),
    staleTime: 15_000,
  });
}

export function useLoanerAssignments() {
  return useQuery({
    queryKey: ['loaner-assignments'],
    queryFn: () => api.get('/loaner-cars/assignments').then(r => r.data.data as LoanerAssignment[]),
    staleTime: 15_000,
    refetchInterval: 60_000,
  });
}

export function useAssignLoaner() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: { workOrderId: string; loanerCarId: string; startDate: string }) =>
      api.post('/loaner-cars/assign', payload).then(r => r.data.data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['loaner-cars'] });
      qc.invalidateQueries({ queryKey: ['loaner-assignments'] });
    },
  });
}

export function useReturnLoaner() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (assignmentId: string) =>
      api.patch(`/loaner-cars/assignments/${assignmentId}/return`).then(r => r.data.data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['loaner-cars'] });
      qc.invalidateQueries({ queryKey: ['loaner-assignments'] });
    },
  });
}
