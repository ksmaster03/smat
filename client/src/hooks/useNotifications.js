import { useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api.js';
import { getSocket } from '../lib/socket.js';
import { useNotificationStore } from '../stores/notifications.js';
import { useAuthStore } from '../stores/auth.js';
export function useNotifications() {
    const setNotifications = useNotificationStore((s) => s.setNotifications);
    const addNotification = useNotificationStore((s) => s.addNotification);
    const user = useAuthStore((s) => s.user);
    // Load initial notifications from REST
    const query = useQuery({
        queryKey: ['notifications'],
        queryFn: () => api.get('/notifications').then((r) => r.data.data),
        enabled: !!user,
        staleTime: 30000,
    });
    useEffect(() => {
        if (query.data)
            setNotifications(query.data.items, query.data.unreadCount);
    }, [query.data, setNotifications]);
    // Subscribe to real-time notifications via Socket.io
    useEffect(() => {
        if (!user)
            return;
        const socket = getSocket();
        const handler = (n) => addNotification(n);
        socket.on('notification:new', handler);
        return () => { socket.off('notification:new', handler); };
    }, [user, addNotification]);
    return query;
}
export function useMarkNotificationRead() {
    const markRead = useNotificationStore((s) => s.markRead);
    const qc = useQueryClient();
    return useMutation({
        mutationFn: (id) => api.patch(`/notifications/${id}/read`).then((r) => r.data),
        onMutate: (id) => markRead(id),
        onSuccess: () => qc.invalidateQueries({ queryKey: ['notifications'] }),
    });
}
export function useMarkAllRead() {
    const markAllRead = useNotificationStore((s) => s.markAllRead);
    const qc = useQueryClient();
    return useMutation({
        mutationFn: () => api.patch('/notifications/read-all').then((r) => r.data),
        onMutate: () => markAllRead(),
        onSuccess: () => qc.invalidateQueries({ queryKey: ['notifications'] }),
    });
}
