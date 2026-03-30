import { create } from 'zustand';
export const useToastStore = create((set) => ({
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
    success: (msg, dur) => useToastStore.getState().push('success', msg, dur),
    error: (msg, dur) => useToastStore.getState().push('error', msg, dur),
    warning: (msg, dur) => useToastStore.getState().push('warning', msg, dur),
    info: (msg, dur) => useToastStore.getState().push('info', msg, dur),
};
