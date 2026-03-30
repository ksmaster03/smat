import { Server as HttpServer } from 'http';
import { Server as SocketServer, type Socket } from 'socket.io';
import { verifyAccessToken } from './jwt.js';
import { pool } from '../db/pool.js';
import pino from 'pino';

const logger = pino({ level: 'info' });

let io: SocketServer;

export function initSocket(httpServer: HttpServer, clientUrl: string): SocketServer {
  const allowedOrigins = clientUrl.split(',').map(s => s.trim());
  io = new SocketServer(httpServer, {
    cors: { origin: allowedOrigins, credentials: true },
    path: '/socket.io',
  });

  // JWT auth middleware for WebSocket
  io.use((socket, next) => {
    const token = socket.handshake.auth?.token as string | undefined;
    if (!token) return next(new Error('Missing token'));
    try {
      const payload = verifyAccessToken(token);
      (socket as SocketWithUser).user = { id: payload.sub, email: payload.email, role: payload.role };
      next();
    } catch {
      next(new Error('Invalid token'));
    }
  });

  io.on('connection', (socket: Socket) => {
    const user = (socket as SocketWithUser).user!;
    logger.info({ userId: user.id, role: user.role }, 'Socket connected');

    // Join user's personal notification room
    socket.join(`user:${user.id}`);

    // Join a chat room (by WO id)
    socket.on('join:room', (woId: string) => {
      socket.join(`room:${woId}`);
    });

    socket.on('leave:room', (woId: string) => {
      socket.leave(`room:${woId}`);
    });

    // Send a chat message
    socket.on('message:send', async (data: { woId: string; body: string; msgType?: string }) => {
      if (!data.woId || !data.body?.trim()) return;

      try {
        // Ensure chat room exists
        await pool.query(
          `INSERT INTO chat_rooms (work_order_id) VALUES ($1)
           ON CONFLICT (work_order_id) DO NOTHING`,
          [data.woId]
        );
        const roomRes = await pool.query<{ id: string }>(
          'SELECT id FROM chat_rooms WHERE work_order_id = $1',
          [data.woId]
        );
        const roomId = roomRes.rows[0]?.id;
        if (!roomId) return;

        const msgRes = await pool.query<{ id: string; created_at: Date }>(
          `INSERT INTO messages (room_id, sender_id, body, msg_type)
           VALUES ($1, $2, $3, $4) RETURNING id, created_at`,
          [roomId, user.id, data.body.trim(), data.msgType ?? 'text']
        );

        const userRes = await pool.query<{ full_name: string; role: string }>(
          'SELECT full_name, role FROM users WHERE id = $1',
          [user.id]
        );

        const payload = {
          id:         msgRes.rows[0].id,
          roomId,
          woId:       data.woId,
          senderId:   user.id,
          senderName: userRes.rows[0]?.full_name ?? 'Unknown',
          senderRole: userRes.rows[0]?.role ?? user.role,
          body:       data.body.trim(),
          msgType:    data.msgType ?? 'text',
          createdAt:  msgRes.rows[0].created_at,
        };

        // Broadcast to everyone in the room (including sender)
        io.to(`room:${data.woId}`).emit('message:new', payload);
      } catch (err) {
        logger.error(err, 'Failed to save message');
      }
    });

    // Mark messages as read
    socket.on('room:read', async (woId: string) => {
      const roomRes = await pool.query<{ id: string }>(
        'SELECT id FROM chat_rooms WHERE work_order_id = $1',
        [woId]
      );
      if (!roomRes.rows[0]) return;
      await pool.query(
        `INSERT INTO message_reads (user_id, room_id, read_at)
         VALUES ($1, $2, NOW())
         ON CONFLICT (user_id, room_id) DO UPDATE SET read_at = NOW()`,
        [user.id, roomRes.rows[0].id]
      );
      socket.to(`room:${woId}`).emit('room:read', { userId: user.id, woId });
    });

    socket.on('disconnect', () => {
      logger.info({ userId: user.id }, 'Socket disconnected');
    });
  });

  return io;
}

export function getIo(): SocketServer {
  if (!io) throw new Error('Socket.io not initialized');
  return io;
}

// Helper: push a notification to a user's socket + persist to DB
export async function pushNotification(params: {
  userId: string;
  eventType: string;
  title: string;
  body: string;
  link?: string;
  entityId?: string;
  entityType?: string;
}): Promise<void> {
  const { rows } = await pool.query<{ id: string; created_at: Date }>(
    `INSERT INTO notifications (user_id, event_type, title, body, link, entity_id, entity_type)
     VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING id, created_at`,
    [params.userId, params.eventType, params.title, params.body,
     params.link ?? null, params.entityId ?? null, params.entityType ?? null]
  );

  if (io) {
    io.to(`user:${params.userId}`).emit('notification:new', {
      id:          rows[0].id,
      eventType:   params.eventType,
      title:       params.title,
      body:        params.body,
      link:        params.link,
      entityId:    params.entityId,
      entityType:  params.entityType,
      createdAt:   rows[0].created_at,
      readAt:      null,
    });
  }
}

interface SocketWithUser extends Socket {
  user?: { id: string; email: string; role: string };
}
