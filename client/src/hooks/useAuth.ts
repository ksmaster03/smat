import { useMutation, useQuery } from '@tanstack/react-query';
import { api } from '../lib/api.js';
import { useAuthStore } from '../stores/auth.js';
import { useNavigate } from 'react-router-dom';

interface LoginPayload { email: string; password: string }

const ROLE_ROUTES: Record<string, string> = {
  cs_officer:     '/cs',
  inspector:      '/inspector',
  service_center: '/service',
  payment:        '/monitor',
  admin:          '/admin',
};

export function useLogin() {
  const setAuth = useAuthStore((s) => s.setAuth);
  const navigate = useNavigate();

  return useMutation({
    mutationFn: (payload: LoginPayload) =>
      api.post('/auth/login', payload).then((r) => r.data.data),
    onSuccess: (data) => {
      setAuth(data.accessToken, data.user);
      navigate(ROLE_ROUTES[data.user.role] ?? '/');
    },
  });
}

export function useGoogleLogin() {
  const setAuth = useAuthStore((s) => s.setAuth);
  const navigate = useNavigate();

  return useMutation({
    mutationFn: (accessToken: string) =>
      api.post('/auth/google/verify', { access_token: accessToken }).then((r) => r.data.data),
    onSuccess: (data) => {
      setAuth(data.accessToken, data.user);
      navigate(ROLE_ROUTES[data.user.role] ?? '/');
    },
  });
}

export function useForgotPassword() {
  return useMutation({
    mutationFn: (email: string) =>
      api.post('/auth/forgot-password', { email }).then((r) => r.data),
  });
}

export function useResetPassword() {
  return useMutation({
    mutationFn: ({ token, newPassword }: { token: string; newPassword: string }) =>
      api.post('/auth/reset-password', { token, newPassword }).then((r) => r.data),
  });
}

export function useLogout() {
  const clearAuth = useAuthStore((s) => s.clearAuth);
  const navigate = useNavigate();

  return useMutation({
    mutationFn: () => api.post('/auth/logout').then((r) => r.data),
    onSuccess: () => {
      clearAuth();
      navigate('/login');
    },
  });
}

export function useMe() {
  const user = useAuthStore((s) => s.user);
  return useQuery({
    queryKey: ['me'],
    queryFn: () => api.get('/auth/me').then((r) => r.data.data),
    enabled: !!user,
    staleTime: 5 * 60 * 1000,
  });
}
