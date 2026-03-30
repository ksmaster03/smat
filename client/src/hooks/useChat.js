import { useEffect, useRef, useState, useCallback } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/api.js';
import { getSocket } from '../lib/socket.js';
import { useAuthStore } from '../stores/auth.js';
export function useChatRooms() {
    return useQuery({
        queryKey: ['chat-rooms'],
        queryFn: () => api.get('/messages/rooms').then((r) => r.data.data),
        staleTime: 10000,
        refetchInterval: 30000,
    });
}
export function useChat(woId) {
    const user = useAuthStore((s) => s.user);
    const [messages, setMessages] = useState([]);
    const [connected, setConnected] = useState(false);
    const bottomRef = useRef(null);
    // Load history from REST — normalise snake_case keys from DB to camelCase
    const { data: history, isLoading } = useQuery({
        queryKey: ['messages', woId],
        queryFn: () => api.get(`/messages/${woId}`).then((r) => 
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        r.data.data.map((m) => ({
            id: m.id,
            roomId: m.room_id ?? m.roomId ?? '',
            woId: m.wo_id ?? m.woId ?? woId ?? '',
            senderId: m.sender_id ?? m.senderId ?? '',
            senderName: m.sender_name ?? m.senderName ?? '',
            senderRole: m.sender_role ?? m.senderRole ?? '',
            body: m.body,
            msgType: m.msg_type ?? m.msgType ?? 'text',
            createdAt: m.created_at ?? m.createdAt ?? new Date().toISOString(),
        }))),
        enabled: !!woId,
    });
    useEffect(() => {
        if (history)
            setMessages(history);
    }, [history]);
    // WebSocket subscription
    useEffect(() => {
        if (!woId || !user)
            return;
        const socket = getSocket();
        socket.emit('join:room', woId);
        setConnected(socket.connected);
        const onConnect = () => setConnected(true);
        const onDisconnect = () => setConnected(false);
        const onMessage = (msg) => {
            setMessages((prev) => {
                if (prev.some((m) => m.id === msg.id))
                    return prev;
                return [...prev, msg];
            });
            setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: 'smooth' }), 50);
        };
        socket.on('connect', onConnect);
        socket.on('disconnect', onDisconnect);
        socket.on('message:new', onMessage);
        // Mark as read when joining
        socket.emit('room:read', woId);
        return () => {
            socket.emit('leave:room', woId);
            socket.off('connect', onConnect);
            socket.off('disconnect', onDisconnect);
            socket.off('message:new', onMessage);
        };
    }, [woId, user]);
    const sendMessage = useCallback((body) => {
        if (!woId || !body.trim())
            return;
        const socket = getSocket();
        socket.emit('message:send', { woId, body: body.trim(), msgType: 'text' });
    }, [woId]);
    // Scroll to bottom on load
    useEffect(() => {
        setTimeout(() => bottomRef.current?.scrollIntoView(), 100);
    }, [messages.length]);
    return { messages, sendMessage, connected, isLoading, bottomRef, currentUserId: user?.id };
}
