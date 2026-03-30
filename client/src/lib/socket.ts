import { io, type Socket } from 'socket.io-client';
import { useAuthStore } from '../stores/auth.js';

let socket: Socket | null = null;

export function getSocket(): Socket {
  // Return existing socket even if still connecting (avoid duplicate instances)
  if (socket) return socket;

  const token = useAuthStore.getState().accessToken;
  socket = io('/', {
    path: '/socket.io',
    auth: { token },
    autoConnect: true,
    reconnectionAttempts: 5,
    reconnectionDelay: 2000,
  });

  socket.on('connect_error', (err) => {
    console.warn('Socket connect error:', err.message);
  });

  return socket;
}

export function disconnectSocket() {
  socket?.disconnect();
  socket = null;
}
