'use client';

import { io } from 'socket.io-client';
import { getApiBaseUrl } from './apiClient';

let socketInstance = null;
let refreshInFlight = false;

export function getSocketOrigin() {
  const explicit = (process.env.NEXT_PUBLIC_SOCKET_URL || '').trim();
  if (explicit) return explicit.replace(/\/+$/, '');
  return getApiBaseUrl().replace(/\/api\/v\d+\/?$/i, '').replace(/\/+$/, '');
}

async function trySilentTokenRefresh() {
  if (refreshInFlight) return false;
  refreshInFlight = true;
  try {
    const res = await fetch(`${getApiBaseUrl()}/auth/refresh`, {
      method: 'POST',
      credentials: 'include',
      headers: { Accept: 'application/json' },
    });
    return res.ok;
  } catch {
    return false;
  } finally {
    refreshInFlight = false;
  }
}

export function getSocket() {
  if (typeof window === 'undefined') return null;
  if (!socketInstance) {
    socketInstance = io(getSocketOrigin(), {
      withCredentials: true,
      autoConnect: false,
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: 12,
      reconnectionDelay: 1200,
      reconnectionDelayMax: 10000,
      timeout: 15000,
    });

    socketInstance.on('connect_error', async (err) => {
      const msg = String(err?.message || '');
      if (
        msg === 'AUTH_INVALID' ||
        msg === 'AUTH_REQUIRED' ||
        msg === 'TOKEN_REVOKED'
      ) {
        const refreshed = await trySilentTokenRefresh();
        if (refreshed && socketInstance && !socketInstance.connected) {
          socketInstance.connect();
        }
      }
    });
  }
  return socketInstance;
}

export function connectSocket() {
  const sock = getSocket();
  if (!sock) return null;
  if (!sock.connected) {
    sock.connect();
  }
  return sock;
}

export function disconnectSocket() {
  if (!socketInstance) return;
  socketInstance.removeAllListeners();
  socketInstance.disconnect();
  socketInstance = null;
}
