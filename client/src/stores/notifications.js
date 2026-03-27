import { create } from 'zustand';
export const useNotificationStore = create((set) => ({
    notifications: [],
    unreadCount: 0,
    setNotifications: (notifications, unreadCount) => set({ notifications, unreadCount }),
    addNotification: (n) => set((s) => ({
        notifications: [n, ...s.notifications].slice(0, 50),
        unreadCount: s.unreadCount + 1,
    })),
    markRead: (id) => set((s) => ({
        notifications: s.notifications.map((n) => n.id === id ? { ...n, readAt: new Date().toISOString() } : n),
        unreadCount: Math.max(0, s.unreadCount - 1),
    })),
    markAllRead: () => set((s) => ({
        notifications: s.notifications.map((n) => ({
            ...n,
            readAt: n.readAt ?? new Date().toISOString(),
        })),
        unreadCount: 0,
    })),
}));
