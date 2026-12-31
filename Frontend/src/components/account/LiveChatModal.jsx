'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  Download,
  FileText,
  ImagePlus,
  MessageSquare,
  Paperclip,
  Send,
  X,
} from 'lucide-react';

function formatFileSize(bytes) {
  const n = Number(bytes) || 0;
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${Math.round(n / 1024)} KB`;
  return `${(n / (1024 * 1024)).toFixed(1)} MB`;
}

function nowTimeLabel() {
  return new Date().toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

function formatLastSeen(value) {
  if (!value) return '';
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    return value.toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
    });
  }
  const str = String(value).trim();
  if (!str) return '';
  // If an ISO timestamp is passed later from Socket.io, format it cleanly
  if (/^\d{4}-\d{2}-\d{2}T/.test(str)) {
    const d = new Date(str);
    if (!Number.isNaN(d.getTime())) {
      const isToday = d.toDateString() === new Date().toDateString();
      const time = d.toLocaleTimeString('en-IN', {
        hour: '2-digit',
        minute: '2-digit',
      });
      if (isToday) return `today at ${time}`;
      return `${d.toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'short',
      })} at ${time}`;
    }
  }
  return str;
}

/**
 * Classic static real-time chat modal (shared by Student Freelancer Chat & Freelancer Client Chat).
 * Stores messages locally in React state until the Socket.io backend is wired.
 */
export default function LiveChatModal({
  isOpen,
  onClose,
  threadId,
  peerName = 'Peer',
  peerAvatar = '',
  peerRole = '',
  peerLastSeen = '',
  isOnline = false,
  projectTitle = '',
  isFreelancerView = false,
  messages = [],
  onSendMessage,
}) {
  const [text, setText] = useState('');
  const [pendingAttachment, setPendingAttachment] = useState(null);
  const [avatarFailed, setAvatarFailed] = useState(false);
  const imageInputRef = useRef(null);
  const fileInputRef = useRef(null);
  const scrollEndRef = useRef(null);

  useEffect(() => {
    setAvatarFailed(false);
  }, [peerAvatar, threadId]);

  useEffect(() => {
    if (!isOpen) return;
    scrollEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [isOpen, messages.length, threadId]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handlePickAttachment = (kind, e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    const previewUrl = URL.createObjectURL(file);
    setPendingAttachment({
      kind, // 'image' | 'file'
      name: file.name,
      size: file.size,
      mimeType: file.type || 'application/octet-stream',
      url: previewUrl,
    });
  };

  const handleSend = (e) => {
    e.preventDefault();
    const trimmed = text.trim();
    if (!trimmed && !pendingAttachment) return;

    onSendMessage?.({
      id: `msg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      sender: 'me',
      text: trimmed,
      attachment: pendingAttachment,
      time: nowTimeLabel(),
    });
    setText('');
    setPendingAttachment(null);
  };

  const clearPending = () => {
    if (pendingAttachment?.url) {
      URL.revokeObjectURL(pendingAttachment.url);
    }
    setPendingAttachment(null);
  };

  const formattedLastSeen = formatLastSeen(peerLastSeen);
  const presenceLabel = isOnline
    ? 'Online'
    : formattedLastSeen
      ? `Last seen ${formattedLastSeen}`
      : 'Last seen unavailable (preview)';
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
        className="w-full max-w-2xl h-[82vh] max-h-[680px] rounded-md bg-white border border-slate-300 shadow-[0_24px_64px_-16px_rgba(15,23,42,0.28)] flex flex-col overflow-hidden"
      >
        {/* Classic Editorial Header: Profile Image, Name & Last Seen */}
        <div className="px-4 sm:px-5 py-3.5 bg-white border-b border-slate-200 flex items-center justify-between gap-3 shrink-0">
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
                  isOnline ? 'bg-emerald-500' : 'bg-slate-400'
                }`}
              />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 min-w-0">
                <h2 className="text-sm sm:text-[15px] font-bold text-slate-900 tracking-tight truncate">
                  {peerName}
                </h2>
                <span className="hidden sm:inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-slate-100 border border-slate-200 text-[10px] font-semibold uppercase tracking-[0.06em] text-slate-600 shrink-0">
                  UI Preview
                </span>
              </div>
              <p
                className={`text-[11px] sm:text-xs truncate mt-0.5 flex items-center gap-1.5 ${
                  isOnline ? 'text-emerald-700 font-medium' : 'text-slate-500'
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                    isOnline ? 'bg-emerald-500' : 'bg-slate-400'
                  }`}
                />
                <span className="truncate">{presenceLabel}</span>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close chat"
            className="w-8 h-8 rounded-md border border-transparent hover:border-slate-200 hover:bg-slate-100 text-slate-500 hover:text-slate-900 inline-flex items-center justify-center transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Project Thread Context Strip */}
        {(projectTitle || peerRole) && (
          <div className="px-4 sm:px-5 py-2 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-3 shrink-0">
            <p className="text-[11px] sm:text-xs text-slate-600 truncate">
              {projectTitle ? (
                <>
                  <span className="font-semibold uppercase tracking-[0.08em] text-[10px] text-slate-400 mr-2">
                    Project
                  </span>
                  <span className="font-medium text-slate-800">{projectTitle}</span>
                </>
              ) : (
                <span className="font-medium text-slate-700">{peerRole}</span>
              )}
            </p>
            <span className="text-[10px] font-semibold uppercase tracking-[0.08em] text-[#1f4f4d] shrink-0">
              {peerRole || (isFreelancerView ? 'Client' : 'Freelancer')}
            </span>
          </div>
        )}

        {/* Message Stream */}
        <div className="flex-1 overflow-y-auto bg-[#f5f6f6] px-4 sm:px-5 py-5 space-y-3.5">
          {messages.length === 0 ? (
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
                    Start discussing milestones, upload reference images, or attach project files inside this thread.
                  </p>
                </div>
                <div className="pt-2 border-t border-slate-100 flex items-center justify-center gap-4 text-[11px] font-medium text-slate-500">
                  <span>Messages</span>
                  <span className="text-slate-300">·</span>
                  <span>Images</span>
                  <span className="text-slate-300">·</span>
                  <span>Files</span>
                </div>
              </div>
            </div>
          ) : (
            messages.map((msg) => {
              const isMe = msg.sender === 'me';
              const att = msg.attachment;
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
                    {att && att.kind === 'image' && (
                      <a
                        href={att.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`block rounded overflow-hidden border ${
                          isMe ? 'border-white/20 bg-black/15' : 'border-slate-200 bg-slate-50'
                        }`}
                      >
                        <img
                          src={att.url}
                          alt={att.name}
                          className="max-h-56 w-auto max-w-full object-cover"
                        />
                      </a>
                    )}

                    {att && att.kind === 'file' && (
                      <a
                        href={att.url}
                        download={att.name}
                        className={`flex items-center gap-2.5 rounded px-3 py-2 border transition-colors ${
                          isMe
                            ? 'bg-white/10 border-white/20 hover:bg-white/15 text-white'
                            : 'bg-slate-50 border-slate-200 hover:bg-slate-100 text-slate-800'
                        }`}
                      >
                        <div
                          className={`w-7 h-7 rounded flex items-center justify-center shrink-0 ${
                            isMe ? 'bg-white/15 text-white' : 'bg-white border border-slate-200 text-[#1f4f4d]'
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
                            {formatFileSize(att.size)}
                          </p>
                        </div>
                        <Download className="w-3.5 h-3.5 shrink-0 opacity-80" />
                      </a>
                    )}

                    {msg.text && (
                      <p className="text-xs sm:text-[13.5px] leading-relaxed whitespace-pre-wrap break-words">
                        {msg.text}
                      </p>
                    )}
                  </div>

                  <p className="mt-1 px-0.5 text-[10px] text-slate-400 tabular-nums">
                    {isMe ? 'You' : peerName} · {msg.time}
                  </p>
                </div>
              );
            })
          )}
          <div ref={scrollEndRef} />
        </div>

        {/* Pending Attachment Preview Strip */}
        {pendingAttachment && (
          <div className="px-4 sm:px-5 py-2.5 bg-slate-50 border-t border-slate-200 flex items-center justify-between gap-3 shrink-0">
            <div className="flex items-center gap-2.5 min-w-0">
              {pendingAttachment.kind === 'image' ? (
                <img
                  src={pendingAttachment.url}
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
                  {pendingAttachment.kind === 'image' ? 'Image attachment' : 'File attachment'} ·{' '}
                  {formatFileSize(pendingAttachment.size)}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={clearPending}
              aria-label="Remove attachment"
              className="w-7 h-7 rounded-md border border-slate-200 bg-white hover:border-rose-300 hover:bg-rose-50 text-slate-500 hover:text-rose-700 inline-flex items-center justify-center cursor-pointer shrink-0 transition-colors"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Classic Composer Bar */}
        <form
          onSubmit={handleSend}
          className="px-3.5 sm:px-5 py-3 bg-white border-t border-slate-200 space-y-2 shrink-0"
        >
          <div className="flex items-center gap-2">
            <input
              ref={imageInputRef}
              type="file"
              accept="image/*"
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
              onClick={() => imageInputRef.current?.click()}
              title="Upload Image"
              aria-label="Upload Image"
              className="h-10 px-2.5 sm:px-3 rounded-md border border-slate-300 bg-white hover:border-[#1f4f4d] hover:bg-slate-50 text-slate-700 hover:text-[#1f4f4d] inline-flex items-center gap-1.5 text-xs font-medium shrink-0 transition-colors cursor-pointer"
            >
              <ImagePlus className="w-4 h-4 shrink-0" />
              <span className="hidden sm:inline">Image</span>
            </button>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              title="Upload File"
              aria-label="Upload File"
              className="h-10 px-2.5 sm:px-3 rounded-md border border-slate-300 bg-white hover:border-[#1f4f4d] hover:bg-slate-50 text-slate-700 hover:text-[#1f4f4d] inline-flex items-center gap-1.5 text-xs font-medium shrink-0 transition-colors cursor-pointer"
            >
              <Paperclip className="w-4 h-4 shrink-0" />
              <span className="hidden sm:inline">File</span>
            </button>

            <input
              type="text"
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Write a message..."
              className="flex-1 min-w-0 h-10 px-3.5 rounded-md border border-slate-300 bg-white focus:border-[#1f4f4d] focus:ring-2 focus:ring-[#1f4f4d]/10 focus:outline-none text-xs sm:text-sm text-slate-900 placeholder:text-slate-400 transition-all"
            />

            <button
              type="submit"
              disabled={!text.trim() && !pendingAttachment}
              aria-label="Send message"
              className="h-10 px-4 rounded-md bg-[#1f4f4d] hover:bg-[#173d3b] border border-[#183d3b] disabled:opacity-45 text-white text-xs sm:text-sm font-medium inline-flex items-center gap-1.5 shrink-0 shadow-[inset_0_1px_0_rgba(255,255,255,0.12),0_1px_2px_rgba(15,23,42,0.16)] transition-colors cursor-pointer disabled:cursor-not-allowed"
            >
              <Send className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Send</span>
            </button>
          </div>

          <p className="text-[10px] text-slate-400 text-center">
            Static UI preview — real-time Socket.io sync will be connected in the next phase.
          </p>
        </form>
      </div>
    </div>
  );
}
