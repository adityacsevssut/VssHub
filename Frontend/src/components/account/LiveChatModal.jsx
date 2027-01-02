'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Ban,
  Check,
  CheckCheck,
  Clock,
  Download,
  FileText,
  ImageOff,
  ImagePlus,
  Info,
  Loader2,
  MessageSquare,
  Paperclip,
  Send,
  X,
} from 'lucide-react';
import { apiRequest } from '@/lib/apiClient';
import { connectSocket } from '@/lib/socketClient';
import {
  MAX_CHAT_FILE_BYTES,
  optimizePdfForChat,
} from '@/utils/pdfOptimizer';

const HARD_CHAT_IMAGE_LIMIT_BYTES = 200 * 1024; // Strictly less than 200 KB
const COMPRESS_TARGET_BYTES = 195 * 1024; // Leave small headroom under 200 KB
const MAX_ORIGINAL_PDF_BYTES = 10 * 1024 * 1024; // Allow larger PDFs to try optimizing down to <= 500 KB
const ALLOWED_CHAT_FILE_EXTS = [
  '.pdf',
  '.zip',
  '.rar',
  '.doc',
  '.docx',
  '.ppt',
  '.pptx',
  '.xls',
  '.xlsx',
  '.txt',
  '.csv',
  '.json',
];

function formatFileSize(bytes) {
  const n = Number(bytes) || 0;
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${Math.round(n / 1024)} KB`;
  return `${(n / (1024 * 1024)).toFixed(1)} MB`;
}

function formatLastSeen(value) {
  if (!value) return '';
  const d = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(d.getTime())) {
    return typeof value === 'string' ? value.trim() : '';
  }
  const time = d.toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
  });
  const now = new Date();
  if (d.toDateString() === now.toDateString()) {
    return `today at ${time}`;
  }
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (d.toDateString() === yesterday.toDateString()) {
    return `yesterday at ${time}`;
  }
  return `${d.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
  })} at ${time}`;
}

function formatMessageTime(msg) {
  if (msg?.createdAt) {
    const d = new Date(msg.createdAt);
    if (!Number.isNaN(d.getTime())) {
      return d.toLocaleTimeString('en-IN', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: true,
      });
    }
  }
  return msg?.time || '';
}

function formatExpiryCountdown(expiresAtIso) {
  if (!expiresAtIso) return '';
  const diffMs = new Date(expiresAtIso).getTime() - Date.now();
  if (!Number.isFinite(diffMs) || diffMs <= 0) return 'Expiring soon';
  const totalMins = Math.ceil(diffMs / 60000);
  if (totalMins < 60) return `Deletes in ${totalMins}m`;
  const hours = Math.ceil(totalMins / 60);
  return `Deletes in ${hours}h`;
}

function dataUrlByteSize(dataUrl) {
  const base64Len = dataUrl?.split(',')[1]?.length || 0;
  return Math.ceil((base64Len * 3) / 4);
}

/**
 * Aggressively compresses chat images client-side so the final payload stays strictly < 200 KB.
 */
async function compressChatImageUnder200KB(file) {
  const imgUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Could not read image file.'));
      el.src = imgUrl;
    });

    const maxDim = 1280;
    let baseW = img.naturalWidth || img.width;
    let baseH = img.naturalHeight || img.height;
    if (baseW > maxDim || baseH > maxDim) {
      const ratio = maxDim / Math.max(baseW, baseH);
      baseW = Math.max(1, Math.round(baseW * ratio));
      baseH = Math.max(1, Math.round(baseH * ratio));
    }

    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Image compression is unavailable in this browser.');

    const scales = [1, 0.85, 0.7, 0.55, 0.42, 0.32];
    const qualities = [0.82, 0.72, 0.62, 0.5, 0.38, 0.28];
    let bestDataUrl = '';
    let bestBytes = Number.MAX_SAFE_INTEGER;

    for (const scale of scales) {
      canvas.width = Math.max(1, Math.round(baseW * scale));
      canvas.height = Math.max(1, Math.round(baseH * scale));
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

      for (const q of qualities) {
        for (const mime of ['image/webp', 'image/jpeg']) {
          const candidate = canvas.toDataURL(mime, q);
          if (!candidate.startsWith(`data:${mime}`)) continue;
          const bytes = dataUrlByteSize(candidate);
          if (bytes < bestBytes) {
            bestBytes = bytes;
            bestDataUrl = candidate;
          }
          if (bytes <= COMPRESS_TARGET_BYTES) {
            return {
              dataUrl: candidate,
              compressedBytes: bytes,
              mimeType: mime,
            };
          }
        }
      }
    }

    if (bestBytes < HARD_CHAT_IMAGE_LIMIT_BYTES) {
      return {
        dataUrl: bestDataUrl,
        compressedBytes: bestBytes,
        mimeType: bestDataUrl.startsWith('data:image/webp') ? 'image/webp' : 'image/jpeg',
      };
    }

    throw new Error(
      'Image could not be compressed below 200 KB. Please choose a smaller image.'
    );
  } finally {
    URL.revokeObjectURL(imgUrl);
  }
}

function isUuid(value) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
    String(value || '')
  );
}

/**
 * Classic real-time chat modal connected to PostgreSQL + Socket.io + private Supabase Storage.
 * Enforces < 200 KB image compression, 48-hour auto-deletion notice, and mutual Terminate Chat after completion.
 */
export default function LiveChatModal({
  isOpen,
  onClose,
  threadId,
  currentUserId = '',
  peerUserId = '',
  peerName = 'Peer',
  peerAvatar = '',
  peerLastSeen = '',
  isOnline = false,
  isProjectCompleted = false,
  isChatTerminated = false,
  chatTerminatedByRole = null,
  onTerminateChat,
  onReadThread,
  showToast,
}) {
  const [messages, setMessages] = useState([]);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [nextBefore, setNextBefore] = useState(null);
  const [sending, setSending] = useState(false);
  const [compressingImage, setCompressingImage] = useState(false);
  const [optimizingPdf, setOptimizingPdf] = useState(false);
  const [chatError, setChatError] = useState('');
  const [text, setText] = useState('');
  const [pendingAttachment, setPendingAttachment] = useState(null);
  const [avatarFailed, setAvatarFailed] = useState(false);
  const [peerTyping, setPeerTyping] = useState(false);
  const [showImagePolicy, setShowImagePolicy] = useState(false);
  const [confirmTerminate, setConfirmTerminate] = useState(false);
  const [terminating, setTerminating] = useState(false);
  const [liveTerminated, setLiveTerminated] = useState(Boolean(isChatTerminated));
  const [liveTerminatedRole, setLiveTerminatedRole] = useState(chatTerminatedByRole || null);
  const [livePresence, setLivePresence] = useState({
    isOnline: Boolean(isOnline),
    lastSeenAt: peerLastSeen || '',
  });

  const imageInputRef = useRef(null);
  const fileInputRef = useRef(null);
  const scrollContainerRef = useRef(null);
  const scrollEndRef = useRef(null);
  const typingTimeoutRef = useRef(null);
  const peerTypingTimerRef = useRef(null);
  const lastTypingEmitRef = useRef(0);
  const skipAutoScrollRef = useRef(false);

  const liveBackendMode = Boolean(isOpen && isUuid(threadId));
  const canTerminate = Boolean(isProjectCompleted && !liveTerminated && onTerminateChat);

  useEffect(() => {
    setAvatarFailed(false);
  }, [peerAvatar, threadId]);

  useEffect(() => {
    setLiveTerminated(Boolean(isChatTerminated));
    setLiveTerminatedRole(chatTerminatedByRole || null);
  }, [isChatTerminated, chatTerminatedByRole, threadId]);

  useEffect(() => {
    setLivePresence({
      isOnline: Boolean(isOnline),
      lastSeenAt: peerLastSeen || '',
    });
  }, [isOnline, peerLastSeen, threadId]);

  useEffect(() => {
    if (!isOpen) {
      setPeerTyping(false);
      setChatError('');
      setShowImagePolicy(false);
      setConfirmTerminate(false);
      return;
    }
    if (!skipAutoScrollRef.current) {
      scrollEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
    skipAutoScrollRef.current = false;
  }, [isOpen, messages.length, peerTyping, threadId]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') {
        if (confirmTerminate) {
          setConfirmTerminate(false);
          return;
        }
        if (showImagePolicy) {
          setShowImagePolicy(false);
          return;
        }
        onClose?.();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose, showImagePolicy, confirmTerminate]);

  const revokePendingUrl = (item) => {
    if (item?.previewUrl) {
      try {
        URL.revokeObjectURL(item.previewUrl);
      } catch {
        // Ignore
      }
    }
  };

  useEffect(() => {
    if (!isOpen) {
      setPendingAttachment((prev) => {
        revokePendingUrl(prev);
        return null;
      });
      setText('');
    }
  }, [isOpen]);

  const markThreadRead = useCallback(() => {
    if (!liveBackendMode) return;
    const sock = connectSocket();
    if (sock?.connected) {
      sock.emit('chat:read', { projectId: threadId });
    } else {
      apiRequest(`/projects/${encodeURIComponent(threadId)}/read`, {
        method: 'POST',
      }).catch(() => {});
    }
    onReadThread?.(threadId);
  }, [liveBackendMode, threadId, onReadThread]);

  // Load persistent message history & subscribe to real-time Socket.io events
  useEffect(() => {
    if (!liveBackendMode) {
      setMessages([]);
      setHasMore(false);
      setNextBefore(null);
      return undefined;
    }

    let cancelled = false;
    setLoadingMessages(true);
    setChatError('');
    setPeerTyping(false);

    apiRequest(`/projects/${encodeURIComponent(threadId)}/messages?limit=40`)
      .then((res) => {
        if (cancelled) return;
        const list = Array.isArray(res?.data?.messages) ? res.data.messages : [];
        setMessages(list);
        setHasMore(Boolean(res?.data?.hasMore));
        setNextBefore(res?.data?.nextBefore || null);
        markThreadRead();
      })
      .catch((err) => {
        if (cancelled) return;
        setChatError(err?.message || 'Could not load conversation history.');
      })
      .finally(() => {
        if (!cancelled) setLoadingMessages(false);
      });

    const sock = connectSocket();
    if (!sock) return () => { cancelled = true; };

    const joinThread = () => {
      sock.emit('thread:join', { projectId: threadId }, (ack) => {
        if (cancelled) return;
        if (ack?.ok) {
          if (ack.chatTerminated) {
            setLiveTerminated(true);
          }
          if (ack.peerPresence) {
            setLivePresence({
              isOnline: Boolean(ack.peerPresence.isOnline),
              lastSeenAt: ack.peerPresence.lastSeenAt || '',
            });
          }
        }
      });
    };

    if (sock.connected) {
      joinThread();
    }

    const onConnect = () => {
      joinThread();
    };

    const onNewMessage = (payload) => {
      if (!payload || payload.projectId !== threadId || !payload.message) return;
      const incoming = payload.message;
      const isMe = currentUserId
        ? incoming.senderId === currentUserId
        : incoming.sender === 'me';

      setMessages((prev) => {
        if (prev.some((m) => m.id === incoming.id)) return prev;
        return [
          ...prev,
          {
            ...incoming,
            sender: isMe ? 'me' : 'peer',
          },
        ];
      });

      if (!isMe) {
        setPeerTyping(false);
        markThreadRead();
      }
    };

    const onTyping = (payload) => {
      if (!payload || payload.projectId !== threadId) return;
      if (currentUserId && payload.userId === currentUserId) return;
      setPeerTyping(Boolean(payload.isTyping));
      if (peerTypingTimerRef.current) clearTimeout(peerTypingTimerRef.current);
      if (payload.isTyping) {
        peerTypingTimerRef.current = setTimeout(() => {
          setPeerTyping(false);
        }, 4000);
      }
    };

    const onReadReceipt = (payload) => {
      if (!payload || payload.projectId !== threadId) return;
      if (currentUserId && payload.readByUserId === currentUserId) return;
      const readAt = payload.readAt || new Date().toISOString();
      setMessages((prev) =>
        prev.map((m) =>
          (m.sender === 'me' || m.senderId === currentUserId) && !m.readAt
            ? { ...m, readAt }
            : m
        )
      );
    };

    const onPresenceUpdate = (payload) => {
      if (!payload || !payload.userId) return;
      if (peerUserId && payload.userId !== peerUserId) return;
      setLivePresence({
        isOnline: Boolean(payload.isOnline),
        lastSeenAt: payload.lastSeenAt || '',
      });
    };

    const onChatTerminated = (payload) => {
      if (!payload || payload.projectId !== threadId) return;
      setLiveTerminated(true);
      setLiveTerminatedRole(payload.chatTerminatedByRole || null);
      setConfirmTerminate(false);
      setPendingAttachment((prev) => {
        revokePendingUrl(prev);
        return null;
      });
      setMessages((prev) =>
        prev.map((m) =>
          m.attachment
            ? {
                ...m,
                attachment: {
                  ...m.attachment,
                  url: '',
                  storagePath: '',
                  isExpired: true,
                },
              }
            : m
        )
      );
    };

    sock.on('connect', onConnect);
    sock.on('chat:new', onNewMessage);
    sock.on('chat:typing', onTyping);
    sock.on('chat:read_receipt', onReadReceipt);
    sock.on('presence:update', onPresenceUpdate);
    sock.on('chat:terminated', onChatTerminated);

    return () => {
      cancelled = true;
      if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
      if (peerTypingTimerRef.current) clearTimeout(peerTypingTimerRef.current);
      sock.emit('chat:typing', { projectId: threadId, isTyping: false });
      sock.emit('thread:leave', { projectId: threadId });
      sock.off('connect', onConnect);
      sock.off('chat:new', onNewMessage);
      sock.off('chat:typing', onTyping);
      sock.off('chat:read_receipt', onReadReceipt);
      sock.off('presence:update', onPresenceUpdate);
      sock.off('chat:terminated', onChatTerminated);
    };
  }, [liveBackendMode, threadId, currentUserId, peerUserId, markThreadRead]);

  const handleLoadOlder = async () => {
    if (!liveBackendMode || !hasMore || !nextBefore || loadingOlder) return;
    setLoadingOlder(true);
    skipAutoScrollRef.current = true;
    const prevHeight = scrollContainerRef.current?.scrollHeight || 0;
    try {
      const res = await apiRequest(
        `/projects/${encodeURIComponent(threadId)}/messages?limit=40&before=${encodeURIComponent(nextBefore)}`
      );
      const older = Array.isArray(res?.data?.messages) ? res.data.messages : [];
      setMessages((prev) => {
        const seen = new Set(prev.map((m) => m.id));
        const uniqueOlder = older.filter((m) => !seen.has(m.id));
        return [...uniqueOlder, ...prev];
      });
      setHasMore(Boolean(res?.data?.hasMore));
      setNextBefore(res?.data?.nextBefore || null);
      requestAnimationFrame(() => {
        const el = scrollContainerRef.current;
        if (el) {
          el.scrollTop = el.scrollHeight - prevHeight;
        }
      });
    } catch (err) {
      showToast?.(err?.message || 'Could not load earlier messages.');
    } finally {
      setLoadingOlder(false);
    }
  };

  const handleTextChange = (e) => {
    const val = e.target.value;
    setText(val);
    if (!liveBackendMode || liveTerminated) return;
    const sock = connectSocket();
    if (!sock?.connected) return;

    const now = Date.now();
    if (val.trim() && now - lastTypingEmitRef.current > 1200) {
      lastTypingEmitRef.current = now;
      sock.emit('chat:typing', { projectId: threadId, isTyping: true });
    }
    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(() => {
      sock.emit('chat:typing', { projectId: threadId, isTyping: false });
    }, 1800);
  };

  const handlePickAttachment = async (kind, e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || liveTerminated) return;

    setChatError('');

    if (kind === 'image') {
      if (!file.type.startsWith('image/')) {
        showToast?.('Please choose a valid JPG, PNG, or WebP image.');
        return;
      }
      if (file.size > 15 * 1024 * 1024) {
        showToast?.('Original image must be smaller than 15 MB.');
        return;
      }

      setCompressingImage(true);
      try {
        const compressed = await compressChatImageUnder200KB(file);
        setPendingAttachment((prev) => {
          revokePendingUrl(prev);
          return {
            kind: 'image',
            name: file.name,
            originalSize: file.size,
            size: compressed.compressedBytes,
            mimeType: compressed.mimeType,
            dataUrl: compressed.dataUrl,
            previewUrl: URL.createObjectURL(file),
          };
        });
      } catch (err) {
        setChatError(
          err?.message || 'Image must be smaller than 200 KB after compression.'
        );
      } finally {
        setCompressingImage(false);
      }
      return;
    }

    const lowerName = file.name.toLowerCase();
    const isPdf = lowerName.endsWith('.pdf') || file.type === 'application/pdf';
    const allowed = ALLOWED_CHAT_FILE_EXTS.some((ext) => lowerName.endsWith(ext));
    if (!allowed) {
      showToast?.(
        'Allowed file types: PDF, ZIP, RAR, DOC/DOCX, PPT/PPTX, XLS/XLSX, TXT, CSV, JSON.'
      );
      return;
    }

    if (isPdf) {
      if (file.size === 0 || file.size > MAX_ORIGINAL_PDF_BYTES) {
        setChatError('Please choose a PDF smaller than 10 MB so it can be optimized under 500 KB.');
        return;
      }
      setOptimizingPdf(true);
      try {
        const result = await optimizePdfForChat(file);
        setPendingAttachment((prev) => {
          revokePendingUrl(prev);
          return {
            kind: 'file',
            file: result.file,
            name: result.file.name,
            originalSize: result.originalBytes,
            size: result.finalBytes,
            savedPct: result.savedPct,
            isOptimizedPdf: true,
            mimeType: 'application/pdf',
            previewUrl: URL.createObjectURL(result.file),
          };
        });
      } catch (err) {
        setChatError(
          err?.message || 'PDF exceeds 500 KB limit. Please compress it further.'
        );
      } finally {
        setOptimizingPdf(false);
      }
      return;
    }

    if (file.size === 0 || file.size > MAX_CHAT_FILE_BYTES) {
      setChatError('Chat files must be between 1 byte and 500 KB max.');
      return;
    }

    setPendingAttachment((prev) => {
      revokePendingUrl(prev);
      return {
        kind: 'file',
        file,
        name: file.name,
        size: file.size,
        mimeType: file.type || 'application/octet-stream',
        previewUrl: URL.createObjectURL(file),
      };
    });
  };

  const clearPending = () => {
    setPendingAttachment((prev) => {
      revokePendingUrl(prev);
      return null;
    });
  };

  const handleRefreshAndOpenAttachment = async (att, download = false) => {
    if (!att || att.isExpired) return;
    if (att.storagePath && liveBackendMode) {
      try {
        const res = await apiRequest(
          `/projects/${encodeURIComponent(threadId)}/chat/attachment-url?storagePath=${encodeURIComponent(att.storagePath)}&download=${download ? '1' : '0'}`
        );
        const freshUrl = res?.data?.url;
        if (freshUrl) {
          window.open(freshUrl, '_blank', 'noopener,noreferrer');
          return;
        }
      } catch (err) {
        if (err?.status === 410) {
          setMessages((prev) =>
            prev.map((m) =>
              m.attachment?.storagePath === att.storagePath
                ? { ...m, attachment: { ...m.attachment, url: '', isExpired: true } }
                : m
            )
          );
          showToast?.('This image was automatically deleted after 48 hours.');
          return;
        }
      }
    }
    if (att.url) {
      window.open(att.url, '_blank', 'noopener,noreferrer');
    }
  };

  const uploadAttachment = async (pending) => {
    if (pending.kind === 'image') {
      const res = await apiRequest(
        `/projects/${encodeURIComponent(threadId)}/chat/image`,
        {
          method: 'POST',
          body: {
            dataUrl: pending.dataUrl,
            fileName: pending.name,
          },
        }
      );
      const uploaded = res?.data?.attachment;
      if (!uploaded?.storagePath) {
        throw new Error('Image upload failed. Please try again.');
      }
      return {
        kind: 'image',
        name: uploaded.name || pending.name,
        sizeBytes: uploaded.sizeBytes || pending.size,
        mimeType: uploaded.mimeType || 'image/webp',
        storagePath: uploaded.storagePath,
      };
    }

    const signRes = await apiRequest(
      `/projects/${encodeURIComponent(threadId)}/chat/file-upload-url`,
      {
        method: 'POST',
        body: {
          fileName: pending.name,
          sizeBytes: pending.size,
        },
      }
    );
    const { signedUrl, storagePath, fileName, sizeBytes, mimeType } = signRes?.data || {};
    if (!signedUrl || !storagePath) {
      throw new Error('Could not initialize file upload.');
    }
    const putRes = await fetch(signedUrl, {
      method: 'PUT',
      headers: { 'Content-Type': mimeType || 'application/octet-stream' },
      body: pending.file,
    });
    if (!putRes.ok) {
      throw new Error('File upload failed. Please try again.');
    }
    return {
      kind: 'file',
      name: fileName || pending.name,
      sizeBytes: sizeBytes || pending.size,
      mimeType: mimeType || 'application/octet-stream',
      storagePath,
    };
  };

  const handleSend = async (e) => {
    e.preventDefault();
    if (!liveBackendMode || sending || compressingImage || optimizingPdf || liveTerminated) return;
    const trimmed = text.trim();
    if (!trimmed && !pendingAttachment) return;

    setSending(true);
    setChatError('');
    try {
      let uploadedAttachment = null;
      if (pendingAttachment) {
        uploadedAttachment = await uploadAttachment(pendingAttachment);
      }

      const sock = connectSocket();
      if (sock?.connected) {
        sock.emit('chat:typing', { projectId: threadId, isTyping: false });
        const ack = await new Promise((resolve) => {
          const timer = setTimeout(
            () => resolve({ ok: false, error: 'TIMEOUT' }),
            8000
          );
          sock.emit(
            'chat:send',
            {
              projectId: threadId,
              text: trimmed,
              attachment: uploadedAttachment,
            },
            (response) => {
              clearTimeout(timer);
              resolve(response || { ok: false });
            }
          );
        });

        if (ack?.ok && ack?.message) {
          setMessages((prev) => {
            if (prev.some((m) => m.id === ack.message.id)) return prev;
            return [...prev, { ...ack.message, sender: 'me' }];
          });
        } else if (ack?.error && ack.error !== 'TIMEOUT') {
          throw new Error(ack.error);
        } else {
          const restRes = await apiRequest(
            `/projects/${encodeURIComponent(threadId)}/messages`,
            {
              method: 'POST',
              body: {
                text: trimmed,
                attachment: uploadedAttachment,
              },
            }
          );
          const sentMsg = restRes?.data?.message;
          if (sentMsg) {
            setMessages((prev) => {
              if (prev.some((m) => m.id === sentMsg.id)) return prev;
              return [...prev, { ...sentMsg, sender: 'me' }];
            });
          }
        }
      } else {
        const restRes = await apiRequest(
          `/projects/${encodeURIComponent(threadId)}/messages`,
          {
            method: 'POST',
            body: {
              text: trimmed,
              attachment: uploadedAttachment,
            },
          }
        );
        const sentMsg = restRes?.data?.message;
        if (sentMsg) {
          setMessages((prev) => {
            if (prev.some((m) => m.id === sentMsg.id)) return prev;
            return [...prev, { ...sentMsg, sender: 'me' }];
          });
        }
      }

      setText('');
      clearPending();
    } catch (err) {
      setChatError(err?.message || 'Could not send message. Please try again.');
    } finally {
      setSending(false);
    }
  };

  const handleConfirmTerminate = async () => {
    if (!canTerminate || terminating) return;
    setTerminating(true);
    setChatError('');
    try {
      const ok = await onTerminateChat(threadId);
      if (ok) {
        setLiveTerminated(true);
        setConfirmTerminate(false);
      }
    } finally {
      setTerminating(false);
    }
  };

  if (!isOpen) return null;

  const formattedLastSeen = formatLastSeen(livePresence.lastSeenAt);
  const presenceLabel = liveTerminated
    ? 'Chat terminated'
    : peerTyping
      ? 'typing...'
      : livePresence.isOnline
        ? 'Online'
        : formattedLastSeen
          ? `Last seen ${formattedLastSeen}`
          : 'Offline';
  const showAvatarImg = Boolean(peerAvatar && !avatarFailed);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-900/55 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label={`Chat with ${peerName}`}
        className="w-full max-w-2xl h-[82vh] max-h-[700px] rounded-md bg-white border border-slate-300 shadow-[0_24px_64px_-16px_rgba(15,23,42,0.28)] flex flex-col overflow-hidden"
      >
        {/* Classic Editorial Header: Avatar, Name, Presence, Terminate Chat & Close */}
        <div className="px-4 sm:px-5 py-3.5 bg-white border-b border-slate-200 flex items-center justify-between gap-2.5 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="relative w-10 h-10 shrink-0">
              {showAvatarImg ? (
                <img
                  src={peerAvatar}
                  alt={peerName}
                  decoding="async"
                  onError={() => setAvatarFailed(true)}
                  className="w-10 h-10 rounded-full object-cover object-top border border-slate-200 bg-slate-100"
                />
              ) : (
                <div className="w-10 h-10 rounded-full bg-[#1f4f4d] border border-[#183d3b] text-white font-semibold text-sm flex items-center justify-center">
                  {(peerName?.trim()?.[0] || 'C').toUpperCase()}
                </div>
              )}
              <span
                title={presenceLabel}
                className={`absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full ring-2 ring-white ${
                  liveTerminated
                    ? 'bg-rose-500'
                    : livePresence.isOnline
                      ? 'bg-emerald-500'
                      : 'bg-slate-400'
                }`}
              />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm sm:text-[15px] font-bold text-slate-900 tracking-tight truncate">
                {peerName}
              </h2>
              <p
                className={`text-[11px] sm:text-xs truncate mt-0.5 flex items-center gap-1.5 ${
                  liveTerminated
                    ? 'text-rose-600 font-medium'
                    : peerTyping || livePresence.isOnline
                      ? 'text-emerald-700 font-medium'
                      : 'text-slate-500'
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                    liveTerminated
                      ? 'bg-rose-500'
                      : livePresence.isOnline
                        ? 'bg-emerald-500'
                        : 'bg-slate-400'
                  }`}
                />
                <span className="truncate">{presenceLabel}</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {liveTerminated ? (
              <span className="h-8 px-2.5 rounded-md border border-rose-200 bg-rose-50 text-rose-700 text-[11px] font-semibold inline-flex items-center gap-1.5">
                <Ban className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Terminated</span>
              </span>
            ) : (
              <button
                type="button"
                disabled={!canTerminate}
                onClick={() => setConfirmTerminate((v) => !v)}
                title={
                  canTerminate
                    ? 'Terminate chat permanently for both sides'
                    : 'Available only after the project is completed successfully'
                }
                className={`h-8 px-2.5 sm:px-3 rounded-md border text-[11px] sm:text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ${
                  canTerminate
                    ? 'border-rose-300 bg-white hover:bg-rose-50 text-rose-700 cursor-pointer'
                    : 'border-slate-200 bg-slate-50 text-slate-400 cursor-not-allowed'
                }`}
              >
                <Ban className="w-3.5 h-3.5 shrink-0" />
                <span className="hidden sm:inline">Terminate Chat</span>
              </button>
            )}

            <button
              type="button"
              onClick={onClose}
              aria-label="Close chat"
              className="w-8 h-8 rounded-md border border-transparent hover:border-slate-200 hover:bg-slate-100 text-slate-500 hover:text-slate-900 inline-flex items-center justify-center transition-colors cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Inline Terminate Confirmation Bar */}
        {confirmTerminate && canTerminate && (
          <div className="px-4 sm:px-5 py-3 bg-rose-50 border-b border-rose-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 shrink-0">
            <p className="text-xs text-rose-900 leading-relaxed">
              Terminate this chat permanently for both sides? Private chat images and files will be deleted from storage. Completed deliverables stay safe in <span className="font-semibold">My Projects</span>.
            </p>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                disabled={terminating}
                onClick={() => setConfirmTerminate(false)}
                className="h-8 px-3 rounded-md border border-slate-300 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={terminating}
                onClick={handleConfirmTerminate}
                className="h-8 px-3 rounded-md bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
              >
                {terminating && <Loader2 className="w-3 h-3 animate-spin" />}
                <span>Confirm Terminate</span>
              </button>
            </div>
          </div>
        )}

        {/* Message Stream */}
        <div
          ref={scrollContainerRef}
          className="flex-1 overflow-y-auto bg-[#f5f6f6] px-4 sm:px-5 py-5 space-y-3.5"
        >
          {loadingMessages ? (
            <div className="h-full flex items-center justify-center">
              <div className="inline-flex items-center gap-2 text-xs text-slate-500 bg-white border border-slate-200 rounded-md px-4 py-2.5">
                <Loader2 className="w-4 h-4 animate-spin text-[#1f4f4d]" />
                <span>Loading messages...</span>
              </div>
            </div>
          ) : messages.length === 0 ? (
            <div className="h-full flex items-center justify-center px-3">
              <div className="w-full max-w-sm bg-white border border-slate-200 rounded-md p-6 text-center shadow-[0_1px_2px_rgba(15,23,42,0.03)] space-y-3">
                <div className="w-10 h-10 rounded-md bg-slate-100 border border-slate-200 text-[#1f4f4d] flex items-center justify-center mx-auto">
                  <MessageSquare className="w-4 h-4" strokeWidth={1.8} />
                </div>
                <div className="space-y-1">
                  <p className="text-sm font-bold text-slate-900 tracking-tight">
                    Conversation unlocked with {peerName}
                  </p>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    Start discussing milestones, share compressed images (&lt; 200 KB, auto-deleted after 48h), or attach project files.
                  </p>
                </div>
                <div className="pt-2 border-t border-slate-100 flex items-center justify-center gap-4 text-[11px] font-medium text-slate-500">
                  <span>Messages</span>
                  <span className="text-slate-300">·</span>
                  <span>Images &lt; 200 KB</span>
                  <span className="text-slate-300">·</span>
                  <span>Files</span>
                </div>
              </div>
            </div>
          ) : (
            <>
              {hasMore && (
                <div className="flex justify-center pb-1">
                  <button
                    type="button"
                    disabled={loadingOlder}
                    onClick={handleLoadOlder}
                    className="h-7 px-3 rounded-md border border-slate-200 bg-white hover:border-[#1f4f4d] text-[11px] font-medium text-slate-600 hover:text-[#1f4f4d] inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50 transition-colors"
                  >
                    {loadingOlder && <Loader2 className="w-3 h-3 animate-spin" />}
                    <span>Load earlier messages</span>
                  </button>
                </div>
              )}

              {messages.map((msg) => {
                const isMe = currentUserId
                  ? msg.senderId === currentUserId
                  : msg.sender === 'me';
                const att = msg.attachment;
                const isDeletedOrExpired = Boolean(att && (att.isExpired || !att.url));

                return (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}
                  >
                    <div
                      className={`max-w-[82%] sm:max-w-[74%] rounded-md px-3.5 py-2.5 space-y-2 ${
                        isMe
                          ? 'bg-[#1f4f4d] border border-[#183d3b] text-white shadow-[0_1px_2px_rgba(15,23,42,0.12)]'
                          : 'bg-white border border-slate-200 text-slate-800 shadow-[0_1px_2px_rgba(15,23,42,0.03)]'
                      }`}
                    >
                      {att && isDeletedOrExpired && (
                        <div
                          className={`flex items-center gap-2 rounded px-3 py-2 border text-[11px] ${
                            isMe
                              ? 'bg-white/10 border-white/20 text-white/85'
                              : 'bg-slate-50 border-slate-200 text-slate-500'
                          }`}
                        >
                          <ImageOff className="w-3.5 h-3.5 shrink-0 opacity-80" />
                          <span>
                            {att.kind === 'image'
                              ? 'Image deleted automatically (48h limit)'
                              : 'Attachment deleted after chat termination'}
                          </span>
                        </div>
                      )}

                      {att && !isDeletedOrExpired && att.kind === 'image' && (
                        <div className="space-y-1">
                          <button
                            type="button"
                            onClick={() => handleRefreshAndOpenAttachment(att, false)}
                            className={`block rounded overflow-hidden border cursor-pointer ${
                              isMe
                                ? 'border-white/20 bg-black/15'
                                : 'border-slate-200 bg-slate-50'
                            }`}
                          >
                            <img
                              src={att.url}
                              alt={att.name}
                              loading="lazy"
                              className="max-h-56 w-auto max-w-full object-cover"
                            />
                          </button>
                          {att.expiresAt && (
                            <p
                              className={`text-[10px] inline-flex items-center gap-1 ${
                                isMe ? 'text-white/75' : 'text-slate-400'
                              }`}
                            >
                              <Clock className="w-2.5 h-2.5 shrink-0" />
                              <span>{formatExpiryCountdown(att.expiresAt)}</span>
                            </p>
                          )}
                        </div>
                      )}

                      {att && !isDeletedOrExpired && att.kind === 'file' && (
                        <button
                          type="button"
                          onClick={() => handleRefreshAndOpenAttachment(att, true)}
                          className={`w-full text-left flex items-center gap-2.5 rounded px-3 py-2 border transition-colors cursor-pointer ${
                            isMe
                              ? 'bg-white/10 border-white/20 hover:bg-white/15 text-white'
                              : 'bg-slate-50 border-slate-200 hover:bg-slate-100 text-slate-800'
                          }`}
                        >
                          <div
                            className={`w-7 h-7 rounded flex items-center justify-center shrink-0 ${
                              isMe
                                ? 'bg-white/15 text-white'
                                : 'bg-white border border-slate-200 text-[#1f4f4d]'
                            }`}
                          >
                            <FileText className="w-3.5 h-3.5" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-semibold truncate">{att.name}</p>
                            <p
                              className={`text-[10px] tabular-nums ${
                                isMe ? 'text-white/75' : 'text-slate-500'
                              }`}
                            >
                              {formatFileSize(att.sizeBytes ?? att.size)}
                            </p>
                          </div>
                          <Download className="w-3.5 h-3.5 shrink-0 opacity-80" />
                        </button>
                      )}

                      {msg.text && (
                        <p className="text-xs sm:text-[13.5px] leading-relaxed whitespace-pre-wrap break-words">
                          {msg.text}
                        </p>
                      )}
                    </div>

                    <p className="mt-1 px-0.5 text-[10px] text-slate-400 tabular-nums inline-flex items-center gap-1">
                      <span>
                        {isMe ? 'You' : peerName} · {formatMessageTime(msg)}
                      </span>
                      {isMe &&
                        (msg.readAt ? (
                          <CheckCheck
                            className="w-3 h-3 text-[#1f4f4d]"
                            aria-label="Read"
                          />
                        ) : (
                          <Check className="w-3 h-3 text-slate-400" aria-label="Sent" />
                        ))}
                    </p>
                  </div>
                );
              })}
            </>
          )}
          <div ref={scrollEndRef} />
        </div>

        {/* Inline 48-Hour Auto-Delete & Image Size Notice (Toggled via Info button) */}
        {showImagePolicy && (
          <div className="px-4 sm:px-5 py-3 bg-[#f4f8f7] border-t border-[#cde4e1] flex items-start justify-between gap-3 shrink-0">
            <div className="flex items-start gap-2.5 min-w-0">
              <div className="w-7 h-7 rounded-md bg-white border border-[#cde4e1] text-[#1f4f4d] flex items-center justify-center shrink-0 mt-0.5">
                <Clock className="w-3.5 h-3.5" />
              </div>
              <div className="space-y-0.5 text-xs text-slate-700 leading-relaxed">
                <p className="font-semibold text-slate-900">
                  Chat Storage Policy (Images &lt; 200 KB · Files &le; 500 KB)
                </p>
                <p>
                  Images are auto-compressed under <span className="font-semibold text-slate-900">200 KB</span> and <span className="font-semibold text-slate-900">deleted automatically just after 48 hours</span>. Files are capped at <span className="font-semibold text-slate-900">500 KB max</span>, and PDFs are automatically optimized before upload. Save important media before it expires.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setShowImagePolicy(false)}
              aria-label="Close image policy"
              className="w-6 h-6 rounded hover:bg-white text-slate-500 hover:text-slate-900 inline-flex items-center justify-center shrink-0 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Inline Error Banner */}
        {chatError && (
          <div className="px-4 sm:px-5 py-2 bg-rose-50 border-t border-rose-200 text-xs text-rose-700 flex items-center justify-between gap-2 shrink-0">
            <span className="truncate">{chatError}</span>
            <button
              type="button"
              onClick={() => setChatError('')}
              aria-label="Dismiss error"
              className="text-rose-600 hover:text-rose-900 cursor-pointer shrink-0"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Compressing Image / Optimizing PDF Indicator */}
        {(compressingImage || optimizingPdf) && (
          <div className="px-4 sm:px-5 py-2.5 bg-slate-50 border-t border-slate-200 flex items-center gap-2 text-xs text-slate-600 shrink-0">
            <Loader2 className="w-3.5 h-3.5 animate-spin text-[#1f4f4d]" />
            <span>
              {compressingImage
                ? 'Compressing image below 200 KB...'
                : 'Optimizing PDF under 500 KB...'}
            </span>
          </div>
        )}

        {/* Pending Attachment Preview Strip */}
        {pendingAttachment && !compressingImage && !optimizingPdf && (
          <div className="px-4 sm:px-5 py-2.5 bg-slate-50 border-t border-slate-200 flex items-center justify-between gap-3 shrink-0">
            <div className="flex items-center gap-2.5 min-w-0">
              {pendingAttachment.kind === 'image' ? (
                <img
                  src={pendingAttachment.previewUrl}
                  alt={pendingAttachment.name}
                  className="w-9 h-9 rounded object-cover border border-slate-300 shrink-0"
                />
              ) : (
                <div className="w-9 h-9 rounded bg-white border border-slate-300 text-[#1f4f4d] flex items-center justify-center shrink-0">
                  <FileText className="w-4 h-4" />
                </div>
              )}
              <div className="min-w-0">
                <p className="text-xs font-semibold text-slate-800 truncate">
                  {pendingAttachment.name}
                </p>
                <p className="text-[11px] text-slate-500 tabular-nums">
                  {pendingAttachment.kind === 'image'
                    ? `Compressed ${formatFileSize(pendingAttachment.originalSize)} → ${formatFileSize(pendingAttachment.size)} (< 200 KB) · Auto-deletes in 48h`
                    : pendingAttachment.isOptimizedPdf && pendingAttachment.savedPct > 0
                      ? `PDF optimized ${formatFileSize(pendingAttachment.originalSize)} → ${formatFileSize(pendingAttachment.size)} (-${pendingAttachment.savedPct}%, max 500 KB)`
                      : `File attachment · ${formatFileSize(pendingAttachment.size)} (max 500 KB)`}
                </p>
              </div>
            </div>
            <button
              type="button"
              disabled={sending}
              onClick={clearPending}
              aria-label="Remove attachment"
              className="w-7 h-7 rounded-md border border-slate-200 bg-white hover:border-rose-300 hover:bg-rose-50 text-slate-500 hover:text-rose-700 inline-flex items-center justify-center cursor-pointer shrink-0 transition-colors disabled:opacity-50"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Composer Bar OR Terminated Banner */}
        {liveTerminated ? (
          <div className="px-4 sm:px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex items-center justify-center gap-2 text-xs text-slate-600 shrink-0">
            <Ban className="w-4 h-4 text-rose-600 shrink-0" />
            <span>
              {liveTerminatedRole === 'system'
                ? 'This session ended automatically 40 minutes after project completion.'
                : `This chat was terminated${
                    liveTerminatedRole ? ` by the ${liveTerminatedRole}` : ''
                  } after project completion. Messaging and uploads are closed.`}
            </span>
          </div>
        ) : (
          <form
            onSubmit={handleSend}
            className="px-3.5 sm:px-5 py-3 bg-white border-t border-slate-200 shrink-0"
          >
            <div className="flex items-center gap-1.5 sm:gap-2">
              <input
                ref={imageInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(e) => handlePickAttachment('image', e)}
                className="hidden"
              />
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,.zip,.rar,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.txt,.csv,.json"
                onChange={(e) => handlePickAttachment('file', e)}
                className="hidden"
              />

              <button
                type="button"
                disabled={sending || compressingImage || optimizingPdf}
                onClick={() => imageInputRef.current?.click()}
                title="Upload Image (auto-compressed under 200 KB, deleted after 48h)"
                aria-label="Upload Image"
                className="h-10 px-2.5 sm:px-3 rounded-md border border-slate-300 bg-white hover:border-[#1f4f4d] hover:bg-slate-50 text-slate-700 hover:text-[#1f4f4d] inline-flex items-center gap-1.5 text-xs font-medium shrink-0 transition-colors cursor-pointer disabled:opacity-50"
              >
                <ImagePlus className="w-4 h-4 shrink-0" />
                <span className="hidden sm:inline">Image</span>
              </button>

              <button
                type="button"
                onClick={() => setShowImagePolicy((v) => !v)}
                aria-expanded={showImagePolicy}
                aria-label="Read image size and 48-hour auto-delete policy"
                title="Images (< 200 KB) auto-delete after 48 hours"
                className={`h-10 w-10 rounded-md border inline-flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                  showImagePolicy
                    ? 'border-[#1f4f4d] bg-[#f4f8f7] text-[#1f4f4d]'
                    : 'border-slate-300 bg-white hover:border-[#1f4f4d] text-slate-500 hover:text-[#1f4f4d]'
                }`}
              >
                <Info className="w-4 h-4" />
              </button>

              <button
                type="button"
                disabled={sending || compressingImage || optimizingPdf}
                onClick={() => fileInputRef.current?.click()}
                title="Upload File (max 500 KB · PDFs auto-optimized)"
                aria-label="Upload File"
                className="h-10 px-2.5 sm:px-3 rounded-md border border-slate-300 bg-white hover:border-[#1f4f4d] hover:bg-slate-50 text-slate-700 hover:text-[#1f4f4d] inline-flex items-center gap-1.5 text-xs font-medium shrink-0 transition-colors cursor-pointer disabled:opacity-50"
              >
                <Paperclip className="w-4 h-4 shrink-0" />
                <span className="hidden sm:inline">File</span>
              </button>

              <input
                type="text"
                value={text}
                maxLength={2000}
                disabled={sending}
                onChange={handleTextChange}
                placeholder="Write a message..."
                className="flex-1 min-w-0 h-10 px-3.5 rounded-md border border-slate-300 bg-white focus:border-[#1f4f4d] focus:ring-2 focus:ring-[#1f4f4d]/10 focus:outline-none text-xs sm:text-sm text-slate-900 placeholder:text-slate-400 transition-all disabled:opacity-60"
              />

              <button
                type="submit"
                disabled={
                  sending ||
                  compressingImage ||
                  optimizingPdf ||
                  (!text.trim() && !pendingAttachment)
                }
                aria-label="Send message"
                className="h-10 px-3.5 sm:px-4 rounded-md bg-[#1f4f4d] hover:bg-[#173d3b] border border-[#183d3b] disabled:opacity-45 text-white text-xs sm:text-sm font-medium inline-flex items-center gap-1.5 shrink-0 shadow-[inset_0_1px_0_rgba(255,255,255,0.12),0_1px_2px_rgba(15,23,42,0.16)] transition-colors cursor-pointer disabled:cursor-not-allowed"
              >
                {sending ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Send className="w-3.5 h-3.5" />
                )}
                <span className="hidden sm:inline">{sending ? 'Sending' : 'Send'}</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
