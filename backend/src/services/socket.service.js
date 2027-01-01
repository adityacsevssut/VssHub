import { Server } from 'socket.io';
import { env } from '../config/env.js';
import { logger } from '../config/logger.js';
import UserModel from '../models/user.model.js';
import ProjectModel, {
  mapMessageRow,
  mapProjectForViewer,
} from '../models/project.model.js';
import AppError from '../utils/AppError.js';
import { ACCESS_COOKIE_NAME, verifyAccessToken } from '../utils/tokens.js';
import {
  MAX_CHAT_FILE_BYTES,
  MAX_CHAT_IMAGE_BYTES,
  createSignedChatAttachmentUrl,
  verifyPrivateChatFileSize,
} from './storage.service.js';
import {
  sendMessagePayloadSchema,
  socketPresenceQuerySchema,
  socketThreadJoinSchema,
  socketTypingSchema,
} from '../validators/project.validator.js';

let ioInstance = null;

// Tracks multi-tab socket connections per userId (in-memory registry backed by DB last_seen_at)
const onlineSocketsByUser = new Map();
const lastSeenCache = new Map();

// Sliding-window rate limiter per socket & event category
function createSocketRateLimiter() {
  const buckets = new Map();
  return function allow(key, maxEvents, windowMs) {
    const now = Date.now();
    const list = buckets.get(key) || [];
    const recent = list.filter((ts) => now - ts < windowMs);
    if (recent.length >= maxEvents) {
      buckets.set(key, recent);
      return false;
    }
    recent.push(now);
    buckets.set(key, recent);
    return true;
  };
}

function parseCookieHeader(cookieHeader) {
  const result = {};
  if (!cookieHeader || typeof cookieHeader !== 'string') return result;
  const parts = cookieHeader.split(';');
  for (const part of parts) {
    const eqIdx = part.indexOf('=');
    if (eqIdx === -1) continue;
    const key = part.slice(0, eqIdx).trim();
    const rawVal = part.slice(eqIdx + 1).trim();
    if (!key) continue;
    try {
      result[key] = decodeURIComponent(rawVal.replace(/^"|"$/g, ''));
    } catch {
      result[key] = rawVal;
    }
  }
  return result;
}

function extractSocketToken(socket) {
  const cookies = parseCookieHeader(socket.handshake.headers?.cookie);
  if (cookies[ACCESS_COOKIE_NAME]) {
    return cookies[ACCESS_COOKIE_NAME];
  }
  const authToken = socket.handshake.auth?.token;
  if (typeof authToken === 'string' && authToken.trim()) {
    return authToken.replace(/^Bearer\s+/i, '').trim();
  }
  const headerAuth = socket.handshake.headers?.authorization;
  if (typeof headerAuth === 'string' && headerAuth.startsWith('Bearer ')) {
    return headerAuth.slice(7).trim();
  }
  return null;
}

function isAllowedOrigin(origin) {
  if (!origin) return true; // Non-browser clients / same-origin upgrade without Origin header
  const normalized = String(origin).trim().replace(/\/+$/, '');
  return env.CORS_ORIGINS.includes(normalized);
}

function roomForUser(userId) {
  return `user:${userId}`;
}

function roomForProject(projectId) {
  return `project:${projectId}`;
}

function formatLastMessagePreview(row) {
  if (!row) return null;
  const text = row.text ? String(row.text).slice(0, 120) : '';
  const fallback =
    row.attachment_kind === 'image'
      ? 'Photo'
      : row.attachment_kind === 'file'
        ? row.attachment_name || 'Attachment'
        : '';
  return {
    id: row.id,
    senderId: row.sender_id,
    preview: text || fallback,
    attachmentKind: row.attachment_kind || null,
    createdAt: row.created_at ? new Date(row.created_at).toISOString() : null,
  };
}

export function isUserOnline(userId) {
  if (!userId) return false;
  const set = onlineSocketsByUser.get(userId);
  return Boolean(set && set.size > 0);
}

export function getCachedLastSeen(userId) {
  return lastSeenCache.get(userId) || '';
}

function validateAttachmentOwnership({ attachment, projectId, userId }) {
  if (!attachment) return null;
  const expectedPrefix = `chat/${projectId}/${userId}/`;
  const path = String(attachment.storagePath || '').trim();
  const relative = path.slice(expectedPrefix.length);
  if (
    !path.startsWith(expectedPrefix) ||
    !relative ||
    relative.includes('/') ||
    relative.includes('\\') ||
    relative.includes('..') ||
    !/^[a-zA-Z0-9._-]+$/.test(relative)
  ) {
    throw new AppError(
      'Invalid attachment path for this project conversation.',
      403,
      'INVALID_ATTACHMENT_PATH'
    );
  }
  return {
    kind: attachment.kind,
    name: attachment.name,
    sizeBytes: Number(attachment.sizeBytes),
    mimeType: attachment.mimeType,
    storagePath: path,
  };
}

/**
 * Shared authorized persistence + real-time broadcast helper used by BOTH Socket.io and REST.
 */
export async function persistAndBroadcastMessage({
  userId,
  projectId,
  text,
  attachment = null,
}) {
  const project = await ProjectModel.findRawById(projectId);
  if (!project) {
    throw new AppError('Project conversation not found.', 404, 'PROJECT_NOT_FOUND');
  }
  const isStudent = project.student_id === userId;
  const isFreelancer = project.freelancer_user_id === userId;
  if (!isStudent && !isFreelancer) {
    throw new AppError('You do not have access to this project chat.', 403, 'FORBIDDEN');
  }
  if (!project.request_accepted) {
    throw new AppError(
      'Chat unlocks only after the freelancer accepts this project request.',
      403,
      'CHAT_LOCKED'
    );
  }
  if (project.chat_terminated) {
    throw new AppError(
      'This chat has been terminated after project completion.',
      403,
      'CHAT_TERMINATED'
    );
  }

  const safeAttachment = validateAttachmentOwnership({ attachment, projectId, userId });
  if (safeAttachment && safeAttachment.kind === 'file') {
    const actualSize = await verifyPrivateChatFileSize(
      safeAttachment.storagePath,
      MAX_CHAT_FILE_BYTES
    );
    if (actualSize) {
      safeAttachment.sizeBytes = actualSize;
    }
  } else if (safeAttachment && safeAttachment.kind === 'image') {
    if (safeAttachment.sizeBytes >= MAX_CHAT_IMAGE_BYTES) {
      throw new AppError(
        'Image must be smaller than 200 KB after compression.',
        413,
        'IMAGE_TOO_LARGE'
      );
    }
  }
  const row = await ProjectModel.createMessage({
    projectId,
    senderId: userId,
    text,
    attachment: safeAttachment,
  });

  let signedUrl = '';
  if (row.attachment_storage_path) {
    signedUrl = await createSignedChatAttachmentUrl({
      storagePath: row.attachment_storage_path,
      fileName: row.attachment_name,
      expiresIn: 900,
      download: row.attachment_kind === 'file',
    });
  }

  const mapped = mapMessageRow(row, { signedUrl });
  const peerUserId = isStudent ? project.freelancer_user_id : project.student_id;

  if (ioInstance) {
    ioInstance.to(roomForProject(projectId)).emit('chat:new', {
      projectId,
      message: mapped,
    });
    ioInstance.to(roomForUser(peerUserId)).emit('thread:notify', {
      projectId,
      lastMessage: formatLastMessagePreview(row),
      senderId: userId,
    });
  }

  return { message: mapped, peerUserId, row };
}

/**
 * Broadcasts sanitized per-viewer project state updates to both participants.
 */
export function emitProjectUpdated(projectRow) {
  if (!ioInstance || !projectRow) return;
  const studentPayload = mapProjectForViewer(projectRow, {
    viewerUserId: projectRow.student_id,
    isUserOnlineFn: isUserOnline,
  });
  const freelancerPayload = mapProjectForViewer(projectRow, {
    viewerUserId: projectRow.freelancer_user_id,
    isUserOnlineFn: isUserOnline,
  });

  ioInstance.to(roomForUser(projectRow.student_id)).emit('project:updated', {
    project: studentPayload,
  });
  ioInstance.to(roomForUser(projectRow.freelancer_user_id)).emit('project:updated', {
    project: freelancerPayload,
  });
}

export function emitReadReceipt(projectId, { readByUserId, readAt, count }, peerUserId) {
  if (!ioInstance || !projectId) return;
  const payload = { projectId, readByUserId, readAt, count };
  ioInstance.to(roomForProject(projectId)).emit('chat:read_receipt', payload);
  if (peerUserId) {
    ioInstance.to(roomForUser(peerUserId)).emit('chat:read_receipt', payload);
  }
}

export function emitChatTerminated(projectRow) {
  if (!ioInstance || !projectRow) return;
  ioInstance.to(roomForProject(projectRow.id)).emit('chat:terminated', {
    projectId: projectRow.id,
    chatTerminatedAt: projectRow.chat_terminated_at
      ? new Date(projectRow.chat_terminated_at).toISOString()
      : new Date().toISOString(),
    chatTerminatedByRole: projectRow.chat_terminated_by_role || null,
  });
  emitProjectUpdated(projectRow);
}

async function broadcastPresenceToPeers(userId, { isOnline, lastSeenAt }) {
  if (!ioInstance || !userId) return;
  try {
    const peerIds = await ProjectModel.getAcceptedPeerUserIds(userId);
    for (const peerId of peerIds) {
      ioInstance.to(roomForUser(peerId)).emit('presence:update', {
        userId,
        isOnline,
        lastSeenAt,
      });
    }
  } catch (err) {
    logger.warn({ err: err?.message, userId }, 'Failed to broadcast presence update');
  }
}

export function initSocketServer(httpServer) {
  if (ioInstance) return ioInstance;

  const io = new Server(httpServer, {
    cors: {
      origin: (origin, callback) => {
        if (isAllowedOrigin(origin)) return callback(null, true);
        logger.warn({ origin }, 'Blocked Socket.io connection from disallowed origin');
        return callback(new Error('Origin not allowed'));
      },
      credentials: true,
      methods: ['GET', 'POST'],
    },
    maxHttpBufferSize: 128 * 1024, // 128 KB max WS frame (media uploads use HTTP/signed URLs)
    pingTimeout: 20000,
    pingInterval: 25000,
    transports: ['websocket', 'polling'],
  });

  // Strict JWT + live DB auth state + token_version check on every WebSocket handshake
  io.use(async (socket, next) => {
    try {
      const origin = socket.handshake.headers?.origin;
      if (!isAllowedOrigin(origin)) {
        return next(new Error('Origin not allowed'));
      }

      const token = extractSocketToken(socket);
      if (!token) {
        return next(new Error('AUTH_REQUIRED'));
      }

      const payload = verifyAccessToken(token);
      const user = await UserModel.findAuthStateById(payload.sub);
      if (!user || !user.is_active) {
        return next(new Error('AUTH_INVALID'));
      }
      if (Number(user.token_version) !== Number(payload.tv ?? -1)) {
        return next(new Error('TOKEN_REVOKED'));
      }
      if (user.role === 'ambassador') {
        return next(new Error('FORBIDDEN_ROLE'));
      }

      socket.data.user = {
        id: user.id,
        email: user.email,
        role: user.role,
        fullName: user.full_name,
      };
      return next();
    } catch {
      return next(new Error('AUTH_INVALID'));
    }
  });

  io.on('connection', async (socket) => {
    const user = socket.data.user;
    const userId = user.id;
    const allowRate = createSocketRateLimiter();

    socket.join(roomForUser(userId));

    let sockets = onlineSocketsByUser.get(userId);
    const wasOffline = !sockets || sockets.size === 0;
    if (!sockets) {
      sockets = new Set();
      onlineSocketsByUser.set(userId, sockets);
    }
    sockets.add(socket.id);

    if (wasOffline) {
      try {
        const lastSeenAt = await ProjectModel.touchUserLastSeen(userId);
        lastSeenCache.set(userId, lastSeenAt);
        await broadcastPresenceToPeers(userId, { isOnline: true, lastSeenAt });
      } catch (err) {
        logger.warn({ err: err?.message, userId }, 'Failed to update presence on connect');
      }
    }

    socket.on('thread:join', async (rawPayload, ack) => {
      const reply = typeof ack === 'function' ? ack : () => {};
      if (!allowRate('thread:join', 30, 10000)) {
        return reply({ ok: false, code: 'RATE_LIMITED', error: 'Too many requests.' });
      }
      const parsed = socketThreadJoinSchema.safeParse(rawPayload);
      if (!parsed.success) {
        return reply({ ok: false, code: 'VALIDATION_ERROR', error: 'Invalid project ID.' });
      }
      try {
        const { projectId } = parsed.data;
        const project = await ProjectModel.findRawById(projectId);
        if (!project) {
          return reply({ ok: false, code: 'NOT_FOUND', error: 'Project thread not found.' });
        }
        const isStudent = project.student_id === userId;
        const isFreelancer = project.freelancer_user_id === userId;
        if (!isStudent && !isFreelancer) {
          return reply({ ok: false, code: 'FORBIDDEN', error: 'Access denied.' });
        }
        if (!project.request_accepted) {
          return reply({ ok: false, code: 'CHAT_LOCKED', error: 'Request not accepted yet.' });
        }

        await socket.join(roomForProject(projectId));

        const peerUserId = isStudent ? project.freelancer_user_id : project.student_id;
        const dbPeerLastSeen = isStudent
          ? project.freelancer_last_seen_at
          : project.student_last_seen_at;
        const lastSeenAt =
          lastSeenCache.get(peerUserId) ||
          (dbPeerLastSeen ? new Date(dbPeerLastSeen).toISOString() : '');

        return reply({
          ok: true,
          projectId,
          chatTerminated: Boolean(project.chat_terminated),
          peerPresence: {
            userId: peerUserId,
            isOnline: isUserOnline(peerUserId),
            lastSeenAt,
          },
        });
      } catch (err) {
        logger.warn({ err: err?.message, userId }, 'thread:join failed');
        return reply({ ok: false, code: 'SERVER_ERROR', error: 'Could not join chat thread.' });
      }
    });

    socket.on('thread:leave', (rawPayload) => {
      const parsed = socketThreadJoinSchema.safeParse(rawPayload);
      if (!parsed.success) return;
      socket.leave(roomForProject(parsed.data.projectId));
    });

    socket.on('chat:send', async (rawPayload, ack) => {
      const reply = typeof ack === 'function' ? ack : () => {};
      if (!allowRate('chat:send', 20, 10000)) {
        return reply({
          ok: false,
          code: 'RATE_LIMITED',
          error: 'Sending too fast. Please wait a moment.',
        });
      }
      const parsed = sendMessagePayloadSchema.safeParse(rawPayload);
      if (!parsed.success) {
        return reply({
          ok: false,
          code: 'VALIDATION_ERROR',
          error: parsed.error.issues[0]?.message || 'Invalid message payload.',
        });
      }
      try {
        const { projectId, text, attachment, clientTempId } = parsed.data;
        const { message } = await persistAndBroadcastMessage({
          userId,
          projectId,
          text,
          attachment: attachment || null,
        });
        return reply({ ok: true, message, clientTempId: clientTempId || null });
      } catch (err) {
        const statusCode = err instanceof AppError ? err.statusCode : 500;
        const code = err instanceof AppError ? err.code : 'SERVER_ERROR';
        const message =
          statusCode >= 500 ? 'Could not send message right now.' : err.message;
        if (statusCode >= 500) {
          logger.error({ err: err?.message, userId }, 'Socket chat:send failed');
        }
        return reply({ ok: false, code, error: message });
      }
    });

    socket.on('chat:typing', (rawPayload) => {
      if (!allowRate('chat:typing', 15, 10000)) return;
      const parsed = socketTypingSchema.safeParse(rawPayload);
      if (!parsed.success) return;
      const room = roomForProject(parsed.data.projectId);
      if (!socket.rooms.has(room)) return;
      socket.to(room).emit('chat:typing', {
        projectId: parsed.data.projectId,
        userId,
        isTyping: parsed.data.isTyping,
      });
    });

    socket.on('chat:read', async (rawPayload, ack) => {
      const reply = typeof ack === 'function' ? ack : () => {};
      if (!allowRate('chat:read', 30, 10000)) {
        return reply({ ok: false, code: 'RATE_LIMITED' });
      }
      const parsed = socketThreadJoinSchema.safeParse(rawPayload);
      if (!parsed.success) {
        return reply({ ok: false, code: 'VALIDATION_ERROR' });
      }
      try {
        const { projectId } = parsed.data;
        const project = await ProjectModel.findRawById(projectId);
        if (!project) return reply({ ok: false, code: 'NOT_FOUND' });
        const isStudent = project.student_id === userId;
        const isFreelancer = project.freelancer_user_id === userId;
        if (!isStudent && !isFreelancer) return reply({ ok: false, code: 'FORBIDDEN' });
        if (!project.request_accepted) return reply({ ok: false, code: 'CHAT_LOCKED' });

        const { count, readAt } = await ProjectModel.markMessagesRead(projectId, userId);
        if (count > 0) {
          const peerUserId = isStudent ? project.freelancer_user_id : project.student_id;
          emitReadReceipt(projectId, { readByUserId: userId, readAt, count }, peerUserId);
        }
        return reply({ ok: true, count, readAt });
      } catch (err) {
        logger.warn({ err: err?.message, userId }, 'chat:read failed');
        return reply({ ok: false, code: 'SERVER_ERROR' });
      }
    });

    socket.on('presence:query', async (rawPayload, ack) => {
      const reply = typeof ack === 'function' ? ack : () => {};
      if (!allowRate('presence:query', 20, 10000)) {
        return reply({ ok: false, code: 'RATE_LIMITED' });
      }
      const parsed = socketPresenceQuerySchema.safeParse(rawPayload);
      if (!parsed.success) {
        return reply({ ok: false, code: 'VALIDATION_ERROR' });
      }
      try {
        // Intersect requested IDs strictly with authorized accepted-thread peers
        const allowedPeerSet = new Set(await ProjectModel.getAcceptedPeerUserIds(userId));
        const presence = {};
        for (const id of parsed.data.userIds) {
          if (!allowedPeerSet.has(id)) continue;
          presence[id] = {
            isOnline: isUserOnline(id),
            lastSeenAt: lastSeenCache.get(id) || '',
          };
        }
        return reply({ ok: true, presence });
      } catch {
        return reply({ ok: false, code: 'SERVER_ERROR' });
      }
    });

    socket.on('disconnect', async () => {
      const activeSet = onlineSocketsByUser.get(userId);
      if (activeSet) {
        activeSet.delete(socket.id);
        if (activeSet.size === 0) {
          onlineSocketsByUser.delete(userId);
          try {
            const lastSeenAt = await ProjectModel.touchUserLastSeen(userId);
            lastSeenCache.set(userId, lastSeenAt);
            await broadcastPresenceToPeers(userId, { isOnline: false, lastSeenAt });
          } catch (err) {
            logger.warn({ err: err?.message, userId }, 'Failed to persist last_seen_at on disconnect');
          }
        }
      }
    });
  });

  ioInstance = io;
  logger.info('Socket.io real-time chat & presence server initialized');
  return io;
}

export async function closeSocketServer() {
  if (!ioInstance) return;
  const io = ioInstance;
  ioInstance = null;
  onlineSocketsByUser.clear();
  await new Promise((resolve) => io.close(resolve));
  logger.info('Socket.io server closed');
}
