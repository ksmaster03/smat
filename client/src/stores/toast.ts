import { create } from 'zustand';

export type ToastType = 'success' | 'error' | 'warning' | 'info';

export interface Toast {
  id: string;
  type: ToastType;
  message: string;
  duration?: number;
}

interface ToastState {
  toasts: Toast[];
  push: (type: ToastType, message: string, duration?: number) => void;
  remove: (id: string) => void;
}

export const useToastStore = create<ToastState>((set) => ({
  toasts: [],
  push: (type, message, duration = 3500) => {
    const id = `toast-${Date.now()}-${Math.random()}`;
    set(s => ({ toasts: [...s.toasts, { id, type, message, duration }] }));
    setTimeout(() => set(s => ({ toasts: s.toasts.filter(t => t.id !== id) })), duration);
  },
  remove: (id) => set(s => ({ toasts: s.toasts.filter(t => t.id !== id) })),
}));

// Shorthand helpers
export const toast = {
  success: (msg: string, dur?: number) => useToastStore.getState().push('success', msg, dur),
  error:   (msg: string, dur?: number) => useToastStore.getState().push('error',   msg, dur),
  warning: (msg: string, dur?: number) => useToastStore.getState().push('warning', msg, dur),
  info:    (msg: string, dur?: number) => useToastStore.getState().push('info',    msg, dur),
};
