'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  Ban,
  Check,
  CheckCircle2,
  Clock,
  CreditCard,
  Download,
  FileArchive,
  Lock,
  MessageCircle,
  MessagesSquare,
  ShieldCheck,
  Sparkles,
  Star,
} from 'lucide-react';
import BackButton from '@/components/common/BackButton';
import LiveChatModal from '@/components/account/LiveChatModal';
import FinalCheckoutCard, {
  computeFinalCheckoutBreakdown,
} from '@/components/account/FinalCheckoutCard';
import RateFreelancerModal from '@/components/modals/RateFreelancerModal';
import { apiRequest } from '@/lib/apiClient';
import {
  compressToZipPackage,
  formatBytes,
} from '@/utils/zipCompressor';

const SESSION_WINDOW_MS = 40 * 60 * 1000;

function formatINR(value) {
  const num = Number(value);
  if (!Number.isFinite(num)) return '₹0';
  return `₹${Math.round(num).toLocaleString('en-IN')}`;
}

function getSessionExpiryMs(req) {
  if (!req?.finalPaid) return null;
  if (req.sessionExpiresAt) {
    const ms = new Date(req.sessionExpiresAt).getTime();
    if (Number.isFinite(ms)) return ms;
  }
  if (req.deliveredAt) {
    const ms = new Date(req.deliveredAt).getTime();
    if (Number.isFinite(ms)) return ms + SESSION_WINDOW_MS;
  }
  return null;
}

function formatCountdownMMSS(remainingMs) {
  const totalSec = Math.max(0, Math.ceil(remainingMs / 1000));
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function formatLocalDateLabel(req) {
  if (req?.createdAtIso) {
    const d = new Date(req.createdAtIso);
    if (!Number.isNaN(d.getTime())) {
      return d.toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      });
    }
  }
  return req?.createdAt || '';
}

function TimelineMilestone({
  stepNumber,
  title,
  badgeText,
  done = false,
  active = false,
  isLast = false,
  children,
}) {
  return (
    <div className="relative pl-9 sm:pl-10 pb-6 last:pb-0">
      {!isLast && (
        <span
          aria-hidden="true"
          className={`absolute left-[13px] top-8 bottom-0 w-[1.5px] ${
            done ? 'bg-[#1f4f4d]' : 'bg-slate-200'
          }`}
        />
      )}

      <span
        aria-hidden="true"
        className={`absolute left-0 top-0.5 w-7 h-7 rounded-md border flex items-center justify-center text-xs font-semibold tabular-nums transition-colors ${
          done
            ? 'bg-[#1f4f4d] border-[#183d3b] text-white'
            : active
              ? 'bg-white border-[#1f4f4d] text-[#1f4f4d] shadow-[0_0_0_3px_rgba(31,79,77,0.08)]'
              : 'bg-slate-50 border-slate-200 text-slate-400'
        }`}
      >
        {done ? <Check className="w-3.5 h-3.5" strokeWidth={2.5} /> : stepNumber}
      </span>

      <div
        className={`rounded-md border p-4 sm:p-5 transition-colors ${
          done
            ? 'bg-white border-slate-200'
            : active
              ? 'bg-[#fbfcfc] border-slate-300'
              : 'bg-slate-50/70 border-slate-200/80'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
          <h3 className="text-sm font-bold text-slate-900 tracking-tight">{title}</h3>
          {badgeText && (
            <span
              className={`px-2 py-0.5 rounded border text-[10px] font-semibold uppercase tracking-[0.06em] ${
                done
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                  : active
                    ? 'bg-[#f4f8f7] border-[#b9d4d0] text-[#1f4f4d]'
                    : 'bg-white border-slate-200 text-slate-500'
              }`}
            >
              {badgeText}
            </span>
          )}
        </div>
        {children && <div className="mt-3.5">{children}</div>}
      </div>
    </div>
  );
}

export default function FreelancersChatView({
  currentUserId = '',
  isFreelancerView = false,
  freelancers = [],
  freelancerRequests,
  goBackHome,
  backLabel = 'Back',
  acceptFreelancerRequest,
  updateFreelancerRequest,
  completeNextRequestPhase,
  payRequestAdvance,
  payRequestFinal,
  freelancerStatus = 'On Campus',
  freelancerResponseTime = '~15m',
  onUpdateAvailability,
  myRatingsByProject = {},
  myRatingsByFreelancer = {},
  onSubmitFreelancerRating,
  onProjectZipDownloaded,
  onDeleteStudentChat,
  onTerminateChat,
  onMarkThreadRead,
  onProjectUpdated,
  showToast,
}) {
  const effectiveRequests = Array.isArray(freelancerRequests)
    ? freelancerRequests
    : [];
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [confirmTerminateBottomId, setConfirmTerminateBottomId] = useState(null);
  const [terminatingBottom, setTerminatingBottom] = useState(false);

  const hasTimedCompletedSession = useMemo(
    () =>
      effectiveRequests.some(
        (r) => r && r.finalPaid && !r.chatTerminated && getSessionExpiryMs(r) !== null
      ),
    [effectiveRequests]
  );

  // Tick every second only while at least one completed 40-min session window is visible
  useEffect(() => {
    if (!hasTimedCompletedSession) return undefined;
    setNowMs(Date.now());
    const id = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(id);
  }, [hasTimedCompletedSession]);

  // Keep completed cards & timeline visible for 40 minutes (or until manually terminated by either side)
  const activeWorkspaceRequests = useMemo(
    () =>
      effectiveRequests.filter((r) => {
        if (!r || r.chatTerminated) return false;
        if (!r.finalPaid) return true;
        const expiryMs = getSessionExpiryMs(r);
        if (expiryMs === null) return false;
        return expiryMs > nowMs;
      }),
    [effectiveRequests, nowMs]
  );

  const [selectedReqId, setSelectedReqId] = useState(
    activeWorkspaceRequests[0]?.id || null
  );
  const [activeView, setActiveView] = useState('list'); // 'list' (cards grid) | 'detail' (timeline page)

  // If the currently viewed project gets terminated (manually or at the 40-min mark), return to workspace list cleanly
  useEffect(() => {
    if (activeView !== 'detail' || !selectedReqId) return;
    const stillVisible = activeWorkspaceRequests.some((r) => r.id === selectedReqId);
    if (!stillVisible) {
      setActiveView('list');
      setSelectedReqId(activeWorkspaceRequests[0]?.id || null);
      setConfirmTerminateBottomId(null);
    }
  }, [activeView, selectedReqId, activeWorkspaceRequests]);

  const openTimelineView = (reqId) => {
    setSelectedReqId(reqId);
    setActiveView('detail');
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const backToCardsView = () => {
    setActiveView('list');
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };
  const [advanceInput, setAdvanceInput] = useState('');
  const [draftPrice, setDraftPrice] = useState('149');
  const [draftPhases, setDraftPhases] = useState('2');
  const [draftAdvanceEnabled, setDraftAdvanceEnabled] = useState(false);
  const [ratingModalOpen, setRatingModalOpen] = useState(false);
  const [ratingBusy, setRatingBusy] = useState(false);
  const [confirmDeleteChatId, setConfirmDeleteChatId] = useState(null);

  const getFreelancerAvgRating = (req) => {
    const liveProfile = freelancers.find((f) => f.id === req?.freelancerId);
    const val = Number(liveProfile?.rating ?? req?.freelancerRating ?? 5.0);
    return Number.isFinite(val) ? val.toFixed(1) : '5.0';
  };

  const activeReq = useMemo(
    () =>
      activeWorkspaceRequests.find((r) => r.id === selectedReqId) ||
      activeWorkspaceRequests[0] ||
      null,
    [activeWorkspaceRequests, selectedReqId]
  );

  const handleAcceptRequest = (reqId, payload) => {
    acceptFreelancerRequest?.(reqId, payload);
  };

  const handleUpdateRequest = (reqId, patch) => {
    updateFreelancerRequest?.(reqId, patch);
  };

  const handleCompletePhase = (reqId) => {
    completeNextRequestPhase?.(reqId);
  };

  const handlePayAdvance = (reqId, amount) => {
    payRequestAdvance?.(reqId, amount);
  };

  const handlePayFinal = (reqId, summary) => {
    payRequestFinal?.(reqId, summary);
  };

  const handleDeleteChat = (reqId) => {
    setActiveView('list');
    onDeleteStudentChat?.(reqId);
  };

  useEffect(() => {
    if (!activeReq) return;
    setSelectedReqId(activeReq.id);
    setConfirmDeleteChatId(null);
    setDraftPrice(String(activeReq.totalPrice || 149));
    setDraftPhases(String(activeReq.totalPhases || 2));
    setDraftAdvanceEnabled(!!activeReq.advanceEnabled);
    setAdvanceInput(
      String(
        activeReq.advancePaid
          ? activeReq.advancePaidAmount
          : activeReq.advanceAmount || Math.max(1, Math.round((activeReq.totalPrice || 149) * 0.4))
      )
    );
  }, [activeReq?.id]);

  const startingPrice = Number(activeReq?.startingPrice ?? activeReq?.totalPrice) || 0;
  const totalPrice = Number(activeReq?.totalPrice) || 0;
  const totalPhases = Math.max(1, Number(activeReq?.totalPhases) || 1);
  const completedPhases = Math.min(
    totalPhases,
    Number(activeReq?.completedPhases) || 0
  );
  const deductedAdvance = activeReq?.advancePaid
    ? Number(activeReq.advancePaidAmount) || 0
    : 0;
  const remainingFinal = Math.max(0, totalPrice - deductedAdvance);
  const finalEstimate = computeFinalCheckoutBreakdown({
    totalPrice,
    deductedAdvance,
    promoApplied: false,
  });
  const displayFinalTotal = activeReq?.finalPaid
    ? Number(activeReq.finalPaidTotal ?? finalEstimate.total)
    : finalEstimate.total;
  const parsedAdvanceVal = Math.max(0, Math.round(Number(advanceInput) || 0));
  const clampedAdvanceVal = Math.min(totalPrice, parsedAdvanceVal);
  const allPhasesDone = activeReq?.requestAccepted && completedPhases >= totalPhases;
  const isChatUnlocked = Boolean(activeReq?.requestAccepted);
  const [chatThreadId, setChatThreadId] = useState(null);
  const [uploadingZip, setUploadingZip] = useState(false);
  const [zipStatusText, setZipStatusText] = useState('');
  const [downloadingZip, setDownloadingZip] = useState(false);
  const [completingBypass, setCompletingBypass] = useState(false);

  const chatTargetReq = useMemo(
    () =>
      chatThreadId
        ? effectiveRequests.find((r) => r.id === chatThreadId) || null
        : null,
    [effectiveRequests, chatThreadId]
  );

  const handleUploadZip = async (e) => {
    const fileList = e.target.files;
    if (!fileList || fileList.length === 0 || !activeReq) return;
    const pickedFiles = Array.from(fileList);
    e.target.value = '';

    setUploadingZip(true);
    setZipStatusText('Compressing ZIP archive...');
    try {
      const pkg = await compressToZipPackage(pickedFiles);
      setZipStatusText(
        `Uploading ${pkg.fileName} (${formatBytes(pkg.compressedSize)})...`
      );

      const signRes = await apiRequest(
        `/projects/${encodeURIComponent(activeReq.id)}/zip/sign-upload`,
        {
          method: 'POST',
          body: {
            fileName: pkg.fileName,
            sizeBytes: pkg.compressedSize,
          },
        }
      );
      const { signedUrl, storagePath, fileName, sizeBytes } = signRes?.data || {};
      if (!signedUrl || !storagePath) {
        throw new Error('Could not initialize ZIP upload.');
      }

      const putRes = await fetch(signedUrl, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/zip' },
        body: pkg.blob,
      });
      if (!putRes.ok) {
        throw new Error('ZIP upload failed. Please try again.');
      }

      const attachRes = await apiRequest(
        `/projects/${encodeURIComponent(activeReq.id)}/zip`,
        {
          method: 'PATCH',
          body: {
            storagePath,
            fileName: fileName || pkg.fileName,
            sizeBytes: sizeBytes || pkg.compressedSize,
          },
        }
      );
      if (attachRes?.data?.project) {
        onProjectUpdated?.(attachRes.data.project);
      }
      showToast?.(
        pkg.savedPct > 0
          ? `ZIP uploaded (${formatBytes(pkg.originalSize)} → ${formatBytes(pkg.compressedSize)}, -${pkg.savedPct}%)`
          : attachRes?.message || `Deliverable uploaded: ${pkg.fileName}`
      );
    } catch (err) {
      showToast?.(err?.message || 'Could not upload ZIP deliverable.');
    } finally {
      setUploadingZip(false);
      setZipStatusText('');
    }
  };

  const handleDownloadDeliverable = async (req) => {
    if (!req?.id || downloadingZip) return;
    if (!req.hasUploadedZip) {
      showToast?.(
        isFreelancerView
          ? 'Please upload the project ZIP archive first.'
          : 'Waiting for the freelancer to upload the deliverable ZIP.'
      );
      return;
    }

    setDownloadingZip(true);
    try {
      const res = await apiRequest(
        `/projects/${encodeURIComponent(req.id)}/zip/download`
      );
      const downloadUrl = res?.data?.downloadUrl;
      const fileName = res?.data?.fileName || req.zipFileName || 'project.zip';
      if (!downloadUrl) {
        throw new Error('Download link is unavailable right now.');
      }
      const a = document.createElement('a');
      a.href = downloadUrl;
      a.download = fileName;
      a.rel = 'noopener noreferrer';
      document.body.appendChild(a);
      a.click();
      a.remove();
      showToast?.(
        isFreelancerView
          ? `Downloading ${fileName}`
          : `Downloading ${fileName} — saved to My Projects`
      );
    } catch (err) {
      showToast?.(err?.message || 'Could not download project ZIP.');
    } finally {
      setDownloadingZip(false);
    }
  };

  return (
    <main className="flex-1 bg-[#f5f6f6] pb-16">
      {/* Classic Editorial Top Header */}
      <div className="bg-white border-b border-slate-200">
        <div
          className={`${
            activeView === 'detail' && activeReq ? 'max-w-4xl' : 'max-w-6xl'
          } mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-6 flex flex-wrap items-center justify-between gap-4`}
        >
          <div className="space-y-3">
            <BackButton
              onClick={
                activeView === 'detail' && activeReq
                  ? backToCardsView
                  : goBackHome
              }
              label={
                activeView === 'detail' && activeReq
                  ? isFreelancerView
                    ? 'Back to Client Workspace'
                    : 'Back to Requests'
                  : backLabel
              }
              variant="box"
            />
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#1f4f4d]">
                {activeView === 'detail' && activeReq
                  ? activeReq.freelancerDomain || 'Project Workspace'
                  : isFreelancerView
                    ? 'Freelancer Workspace'
                    : 'Project Workspace'}
              </p>
              <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight mt-0.5">
                {activeView === 'detail' && activeReq
                  ? isFreelancerView
                    ? 'Client Timeline'
                    : 'Project Timeline'
                  : isFreelancerView
                    ? 'Client Workspace'
                    : 'Freelancers (Chat)'}
              </h1>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
              {activeWorkspaceRequests.length > 0 && (
                <div className="h-9 inline-flex items-center gap-2 px-3 rounded-md bg-slate-50 border border-slate-200 text-xs font-medium text-slate-700 tabular-nums">
                  <MessagesSquare className="w-3.5 h-3.5 text-[#1f4f4d]" />
                  <span>
                    {activeWorkspaceRequests.length}{' '}
                    {activeWorkspaceRequests.length === 1 ? 'Active Thread' : 'Active Threads'}
                  </span>
                </div>
              )}
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-7 sm:py-9">
        {activeWorkspaceRequests.length === 0 || !activeReq ? (
          <div className="bg-white border border-slate-200 rounded-md p-10 sm:p-14 text-center max-w-2xl mx-auto shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
            <div className="w-11 h-11 rounded-md bg-slate-100 border border-slate-200 text-[#1f4f4d] flex items-center justify-center mx-auto">
              <MessagesSquare className="w-5 h-5" strokeWidth={1.7} />
            </div>
            <h2 className="mt-4 text-base sm:text-lg font-bold text-slate-900 tracking-tight">
              {isFreelancerView
                ? 'No Client Requests Yet'
                : 'No Project Requests Yet'}
            </h2>
            <p className="mt-1.5 text-xs sm:text-sm text-slate-500 max-w-md mx-auto leading-relaxed">
              {isFreelancerView
                ? 'Incoming project requests sent by students will appear here so you can quote costs, manage phases, and upload final ZIP deliverables.'
                : 'Send a custom request from any freelancer card to track request acceptance, in-app real-time chat, milestone phases, payments, and project download here.'}
            </p>
          </div>
        ) : activeView === 'list' ? (
          /* PAGE 1: Dedicated Client / Project Request Cards Grid (Active only; completed projects live in My Projects) */
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
              {activeWorkspaceRequests.map((req) => {
                const cardChatUnlocked = Boolean(req.requestAccepted);
                const cardExpiryMs = getSessionExpiryMs(req);
                const cardRemainingMs = cardExpiryMs ? Math.max(0, cardExpiryMs - nowMs) : 0;
                const statusLabel = req.finalPaid
                  ? `Completed · ${formatCountdownMMSS(cardRemainingMs)} left`
                  : req.requestAccepted
                    ? `Phase ${Math.min(req.completedPhases || 0, req.totalPhases)}/${req.totalPhases}`
                    : 'Pending Acceptance';
                const counterpartyName = isFreelancerView
                  ? req.studentName || 'Client'
                  : req.freelancerName || 'Freelancer';
                const counterpartyAvatar = isFreelancerView
                  ? req.studentAvatar || ''
                  : freelancers.find((f) => f.id === req.freelancerId)?.avatar ||
                    req.freelancerAvatar ||
                    '';
                const peerOnline = isFreelancerView
                  ? Boolean(req.studentOnline)
                  : Boolean(req.freelancerOnline);
                const initial = (counterpartyName[0] || 'C').toUpperCase();

                return (
                  <article
                    key={req.id}
                    className="group relative bg-white border border-slate-200 hover:border-[#1f4f4d]/60 rounded-md overflow-hidden flex flex-col justify-between shadow-[0_1px_2px_rgba(15,23,42,0.04)] hover:shadow-[0_10px_24px_-16px_rgba(31,79,77,0.28)] transition-all"
                  >
                    <span
                      aria-hidden="true"
                      className={`h-[3px] w-full block ${
                        req.finalPaid
                          ? 'bg-emerald-500'
                          : req.requestAccepted
                            ? 'bg-[#1f4f4d]'
                            : 'bg-slate-200'
                      }`}
                    />

                    {/* Clickable Card Body -> Opens Page 2 Timeline */}
                    <button
                      type="button"
                      onClick={() => openTimelineView(req.id)}
                      className="flex-1 w-full text-left p-5 space-y-4 cursor-pointer"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="relative w-10 h-10 shrink-0">
                            {counterpartyAvatar ? (
                              <img
                                src={counterpartyAvatar}
                                alt={counterpartyName}
                                className="w-10 h-10 rounded-full object-cover object-top border border-slate-200 bg-slate-100"
                              />
                            ) : (
                              <div className="w-10 h-10 rounded-full bg-[#1f4f4d] border border-[#183d3b] text-white font-semibold text-sm flex items-center justify-center">
                                {initial}
                              </div>
                            )}
                            <span
                              className={`absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full ring-2 ring-white ${
                                peerOnline ? 'bg-emerald-500' : 'bg-slate-400'
                              }`}
                            />
                          </div>

                          <div className="min-w-0">
                            <p className="text-sm font-bold text-slate-900 truncate">
                              {counterpartyName}
                            </p>
                            <p className="text-[11px] text-slate-500 truncate">
                              {req.freelancerDomain}
                            </p>
                          </div>
                        </div>

                        <span className="text-sm font-bold text-[#1f4f4d] shrink-0 tabular-nums">
                          {req.requestAccepted
                            ? `₹${req.totalPrice}`
                            : `From ₹${req.startingPrice ?? req.totalPrice}`}
                        </span>
                      </div>

                      <div className="space-y-1.5 min-w-0">
                        <h2 className="text-[15px] font-bold text-slate-900 tracking-tight leading-snug line-clamp-1 group-hover:text-[#1f4f4d] transition-colors">
                          {req.projectTitle}
                        </h2>
                        {req.requirement && (
                          <p className="text-xs text-slate-500 leading-relaxed line-clamp-2">
                            {req.requirement}
                          </p>
                        )}
                      </div>

                      <div className="pt-1 flex items-center justify-between gap-2">
                        <span
                          className={`px-2 py-0.5 rounded border text-[10px] font-semibold uppercase tracking-[0.05em] ${
                            req.finalPaid
                              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                              : req.requestAccepted
                                ? 'bg-[#f4f8f7] border-[#b9d4d0] text-[#1f4f4d]'
                                : 'bg-slate-50 border-slate-200 text-slate-600'
                          }`}
                        >
                          {statusLabel}
                        </span>
                        <span className="text-[11px] text-slate-400 tabular-nums">
                          {formatLocalDateLabel(req)}
                        </span>
                      </div>
                    </button>

                    {/* Per-Card Footer: Chat Button + Open Timeline */}
                    <div className="px-5 py-3 border-t border-slate-200 bg-slate-50/70 flex items-center justify-between gap-2">
                      <button
                        type="button"
                        disabled={!cardChatUnlocked}
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedReqId(req.id);
                          setChatThreadId(req.id);
                        }}
                        title={
                          cardChatUnlocked
                            ? `Open chat with ${counterpartyName}`
                            : 'Chat unlocks after the project request is accepted'
                        }
                        className={`h-8 px-3 rounded-md border text-xs font-medium inline-flex items-center gap-1.5 transition-colors shrink-0 ${
                          cardChatUnlocked
                            ? 'bg-[#1f4f4d] hover:bg-[#173d3b] border-[#183d3b] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.12),0_1px_2px_rgba(15,23,42,0.14)] cursor-pointer'
                            : 'bg-white border-slate-200 text-slate-400 cursor-not-allowed'
                        }`}
                      >
                        {cardChatUnlocked ? (
                          <>
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0" />
                            <MessageCircle className="w-3.5 h-3.5 shrink-0" />
                            <span>Chat</span>
                            {Number(req.unreadCount || 0) > 0 && (
                              <span className="ml-0.5 px-1.5 min-w-[18px] h-[18px] rounded-full bg-emerald-400 text-[#0f2e2c] text-[10px] font-bold inline-flex items-center justify-center tabular-nums">
                                {req.unreadCount > 99 ? '99+' : req.unreadCount}
                              </span>
                            )}
                          </>
                        ) : (
                          <>
                            <Lock className="w-3 h-3 shrink-0" />
                            <span>Chat</span>
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => openTimelineView(req.id)}
                        className="h-8 px-3 rounded-md border border-slate-300 bg-white hover:border-[#1f4f4d] hover:bg-slate-50 text-slate-800 hover:text-[#1f4f4d] text-xs font-semibold inline-flex items-center justify-center transition-colors cursor-pointer shrink-0"
                      >
                        View Timeline
                      </button>
                    </div>
                  </article>
                );
              })}
          </div>
        ) : (() => {
          /* PAGE 2: Dedicated Full-Width Project Timeline Page */
          const peerNameDetail = isFreelancerView
            ? activeReq.studentName || 'Student'
            : activeReq.freelancerName || 'Freelancer';
          const peerAvatarDetail = isFreelancerView
            ? activeReq.studentAvatar || ''
            : freelancers.find((f) => f.id === activeReq.freelancerId)?.avatar ||
              activeReq.freelancerAvatar ||
              '';
          const peerOnlineDetail = isFreelancerView
            ? Boolean(activeReq.studentOnline)
            : Boolean(activeReq.freelancerOnline);
          const peerInitialDetail = (peerNameDetail[0] || 'C').toUpperCase();
          const completedStepsCount = [
            Boolean(activeReq.requestAccepted),
            Boolean(activeReq.requestAccepted),
            completedPhases >= 1,
            Boolean(
              activeReq.advancePaid ||
                (activeReq.requestAccepted &&
                  !activeReq.advanceEnabled &&
                  completedPhases >= 1)
            ),
            Boolean(activeReq.finalPaid),
            Boolean(activeReq.finalPaid),
          ].filter(Boolean).length;
          const progressPct = Math.round((completedStepsCount / 6) * 100);

          return (
          <section className="max-w-4xl mx-auto space-y-5">
              {/* Project Overview Header Card */}
              <div className="bg-white border border-slate-200 rounded-md overflow-hidden shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
                <span
                  aria-hidden="true"
                  className={`h-[3px] w-full block ${
                    activeReq.finalPaid
                      ? 'bg-emerald-500'
                      : activeReq.requestAccepted
                        ? 'bg-[#1f4f4d]'
                        : 'bg-slate-200'
                  }`}
                />

                <div className="p-4 sm:p-6">
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-4 border-b border-slate-200">
                    <div className="flex items-start gap-3.5 min-w-0">
                      <div className="relative w-12 h-12 shrink-0 mt-0.5">
                        {peerAvatarDetail ? (
                          <img
                            src={peerAvatarDetail}
                            alt={peerNameDetail}
                            className="w-12 h-12 rounded-full object-cover object-top border border-slate-200 bg-slate-100"
                          />
                        ) : (
                          <div className="w-12 h-12 rounded-full bg-[#1f4f4d] border border-[#183d3b] text-white font-semibold text-base flex items-center justify-center">
                            {peerInitialDetail}
                          </div>
                        )}
                        <span
                          className={`absolute bottom-0 right-0 w-3 h-3 rounded-full ring-2 ring-white ${
                            peerOnlineDetail ? 'bg-emerald-500' : 'bg-slate-400'
                          }`}
                        />
                      </div>

                      {/* Sequential stack: Project Name -> Client Name -> Email -> Badges */}
                      <div className="min-w-0 space-y-1">
                        <h2 className="text-lg sm:text-xl font-bold text-slate-900 tracking-tight leading-snug">
                          {activeReq.projectTitle}
                        </h2>

                        <p className="text-xs sm:text-sm text-slate-600 leading-snug">
                          <span className="text-slate-500">
                            {isFreelancerView ? 'Client: ' : 'Freelancer: '}
                          </span>
                          <span className="font-semibold text-slate-900">
                            {peerNameDetail}
                          </span>
                        </p>

                        {isFreelancerView && activeReq.studentEmail ? (
                          <p className="text-xs sm:text-[13px] text-slate-500 leading-snug break-all sm:break-normal">
                            {activeReq.studentEmail}
                          </p>
                        ) : !isFreelancerView && activeReq.freelancerCollege ? (
                          <p className="text-xs sm:text-[13px] text-slate-500 leading-snug">
                            {activeReq.freelancerCollege}
                          </p>
                        ) : null}

                        <div className="pt-1.5 flex flex-wrap items-center gap-2">
                          <span className="inline-flex items-center px-2 py-0.5 rounded bg-slate-100 border border-slate-200 text-slate-700 text-[11px] font-medium">
                            {activeReq.freelancerDomain}
                          </span>
                          {!isFreelancerView && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-white border border-slate-200 text-slate-800 text-[11px] font-medium tabular-nums">
                              <Star className="w-3 h-3 fill-[#1f4f4d] text-[#1f4f4d]" />
                              <span>{getFreelancerAvgRating(activeReq)} Avg</span>
                            </span>
                          )}
                          <span
                            className={`px-2 py-0.5 rounded border text-[10px] font-semibold uppercase tracking-[0.06em] ${
                              activeReq.finalPaid
                                ? 'bg-[#1f4f4d] border-[#183d3b] text-white'
                                : activeReq.requestAccepted
                                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                                  : 'bg-slate-100 border-slate-200 text-slate-600'
                            }`}
                          >
                            {activeReq.finalPaid
                              ? 'Project Completed'
                              : activeReq.requestAccepted
                                ? 'In Progress'
                                : 'Pending Acceptance'}
                          </span>
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={!isChatUnlocked}
                      onClick={() => setChatThreadId(activeReq.id)}
                      className={`w-full sm:w-auto h-10 px-5 rounded-md border text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2.5 transition-all shrink-0 sm:self-start ${
                        isChatUnlocked
                          ? 'bg-gradient-to-b from-[#26605d] to-[#1b4644] hover:from-[#215552] hover:to-[#163a38] border-[#163a38] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.18),0_2px_6px_-1px_rgba(22,58,56,0.32)] active:scale-[0.99] cursor-pointer'
                          : 'bg-slate-50 border-slate-200 text-slate-400 cursor-not-allowed'
                      }`}
                    >
                      {isChatUnlocked ? (
                        <>
                          <span className="relative flex h-2 w-2 shrink-0">
                            {peerOnlineDetail && (
                              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-300 opacity-75" />
                            )}
                            <span
                              className={`relative inline-flex rounded-full h-2 w-2 ${
                                peerOnlineDetail ? 'bg-emerald-400' : 'bg-slate-300'
                              }`}
                            />
                          </span>
                          <MessageCircle className="w-4 h-4 shrink-0" />
                          <span>Open Chat</span>
                        </>
                      ) : (
                        <>
                          <Lock className="w-3.5 h-3.5 shrink-0" />
                          <span>Chat Locked (Pending)</span>
                        </>
                      )}
                    </button>
                  </div>

                  {activeReq.requirement && (
                    <p className="mt-4 text-xs sm:text-sm text-slate-600 bg-slate-50 border border-slate-200 rounded-md px-4 py-3 leading-relaxed text-justify [hyphens:auto]">
                      <span className="font-semibold text-slate-900">Brief:</span>{' '}
                      {activeReq.requirement}
                    </p>
                  )}

                  <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 border border-slate-200 rounded-md overflow-hidden bg-white">
                    <div className="p-3 sm:p-3.5 border-b lg:border-b-0 border-r border-slate-200">
                      <p className="text-[10px] font-semibold uppercase tracking-[0.06em] text-slate-500">
                        Starting Price
                      </p>
                      <p className="text-sm sm:text-base font-bold text-slate-900 mt-1 tabular-nums">
                        {formatINR(startingPrice)}
                      </p>
                    </div>
                    <div className="p-3 sm:p-3.5 border-b lg:border-b-0 sm:border-r border-slate-200">
                      <p className="text-[10px] font-semibold uppercase tracking-[0.06em] text-slate-500">
                        Project Cost
                      </p>
                      <p className="text-sm sm:text-base font-bold text-slate-900 mt-1 tabular-nums">
                        {activeReq.requestAccepted ? formatINR(totalPrice) : 'Pending'}
                      </p>
                    </div>
                    <div className="p-3 sm:p-3.5 border-b lg:border-b-0 border-r sm:border-r-0 lg:border-r border-slate-200">
                      <p className="text-[10px] font-semibold uppercase tracking-[0.06em] text-slate-500">
                        Phases
                      </p>
                      <p className="text-sm sm:text-base font-bold text-[#1f4f4d] mt-1 tabular-nums">
                        {activeReq.requestAccepted
                          ? `${completedPhases} / ${totalPhases}`
                          : 'Pending'}
                      </p>
                    </div>
                    <div className="p-3 sm:p-3.5 border-b sm:border-b-0 sm:border-r border-slate-200">
                      <p className="text-[10px] font-semibold uppercase tracking-[0.06em] text-slate-500">
                        Advance Paid
                      </p>
                      <p className="text-sm sm:text-base font-bold text-slate-900 mt-1 tabular-nums">
                        {activeReq.advancePaid
                          ? formatINR(deductedAdvance)
                          : activeReq.advanceEnabled
                            ? 'Pending'
                            : 'Off'}
                      </p>
                    </div>
                    <div className="col-span-2 sm:col-span-2 lg:col-span-1 p-3 sm:p-3.5 bg-[#f4f8f7]">
                      <p className="text-[10px] font-semibold uppercase tracking-[0.06em] text-[#1f4f4d]">
                        Final Payable
                      </p>
                      <p className="text-sm sm:text-base font-bold text-[#1f4f4d] mt-1 tabular-nums">
                        {activeReq.finalPaid
                          ? 'Paid'
                          : activeReq.requestAccepted
                            ? formatINR(finalEstimate.total)
                            : 'Pending'}
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Classic Connected Vertical Project Timeline */}
              <div className="bg-white border border-slate-200 rounded-md p-4 sm:p-6 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
                <div className="flex flex-wrap items-center justify-between gap-3 pb-4 mb-6 border-b border-slate-200">
                  <div>
                    <h2 className="text-base font-bold text-slate-900 tracking-tight">
                      Project Timeline
                    </h2>
                  </div>

                  <div className="flex items-center gap-3">
                    <span className="text-[11px] font-semibold text-slate-600 tabular-nums whitespace-nowrap">
                      {completedStepsCount} / 6 steps · {progressPct}%
                    </span>
                    <div
                      aria-hidden="true"
                      className="w-24 sm:w-32 h-1.5 rounded-full bg-slate-200 overflow-hidden"
                    >
                      <div
                        className="h-full bg-[#1f4f4d] transition-all duration-300"
                        style={{ width: `${progressPct}%` }}
                      />
                    </div>
                  </div>
                </div>

                <div>
                  {/* 1. Request Accepted (Inline Accept & Quote inside Timeline for Freelancer) */}
                  <TimelineMilestone
                    stepNumber={1}
                    title="Request Accepted"
                    badgeText={
                      activeReq.requestAccepted
                        ? 'Accepted'
                        : isFreelancerView
                          ? 'Action Required'
                          : 'Waiting for Freelancer'
                    }
                    done={activeReq.requestAccepted}
                    active={!activeReq.requestAccepted}
                  >
                    {!isFreelancerView ? (
                      <p className="text-xs sm:text-sm text-slate-600">
                        {activeReq.requestAccepted
                          ? `${activeReq.freelancerName} accepted your project for ₹${totalPrice} across ${totalPhases} ${
                              totalPhases === 1 ? 'phase' : 'phases'
                            }.`
                          : `Your request has been sent to ${activeReq.freelancerName}. Once accepted, communication and milestone progress will unlock automatically.`}
                      </p>
                    ) : !activeReq.requestAccepted ? (
                      <div className="space-y-4">
                        <p className="text-xs sm:text-sm text-slate-600">
                          Set the Project Cost, number of Phases, and Advance Payment option to accept this client request.
                        </p>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                          <div>
                            <label className="block text-xs font-semibold text-slate-700 mb-1">
                              Project Cost (₹)
                            </label>
                            <input
                              type="number"
                              min={1}
                              value={draftPrice}
                              onChange={(e) => setDraftPrice(e.target.value)}
                              className="w-full h-[40px] px-3 rounded-md border border-slate-300 bg-white text-sm text-slate-900 focus:outline-none focus:border-[#1f4f4d] focus:ring-2 focus:ring-[#1f4f4d]/10 tabular-nums"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-semibold text-slate-700 mb-1">
                              Number of Phases
                            </label>
                            <select
                              value={draftPhases}
                              onChange={(e) => setDraftPhases(e.target.value)}
                              className="w-full h-[40px] px-3 rounded-md border border-slate-300 bg-white text-sm text-slate-900 focus:outline-none focus:border-[#1f4f4d] focus:ring-2 focus:ring-[#1f4f4d]/10"
                            >
                              {[1, 2, 3, 4, 5].map((n) => (
                                <option key={n} value={n}>
                                  {n} {n === 1 ? 'Phase' : 'Phases'}
                                </option>
                              ))}
                            </select>
                          </div>
                          <div>
                            <label className="block text-xs font-semibold text-slate-700 mb-1">
                              Advance Payment (Optional)
                            </label>
                            <button
                              type="button"
                              onClick={() => setDraftAdvanceEnabled((v) => !v)}
                              className={`w-full h-[40px] px-3 rounded-md border text-xs font-semibold flex items-center justify-between transition-colors cursor-pointer ${
                                draftAdvanceEnabled
                                  ? 'bg-[#f4f8f7] border-[#1f4f4d]/50 text-[#1f4f4d]'
                                  : 'bg-white border-slate-300 text-slate-600'
                              }`}
                            >
                              <span>
                                {draftAdvanceEnabled ? 'Advance: ON' : 'Advance: OFF'}
                              </span>
                              <span
                                className={`w-8 h-[18px] rounded-full p-0.5 flex items-center transition-colors ${
                                  draftAdvanceEnabled
                                    ? 'bg-[#1f4f4d] justify-end'
                                    : 'bg-slate-300 justify-start'
                                }`}
                              >
                                <span className="w-3.5 h-3.5 rounded-full bg-white shadow-sm block" />
                              </span>
                            </button>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() =>
                            handleAcceptRequest(activeReq.id, {
                              totalPrice: Number(draftPrice) || 149,
                              totalPhases: Number(draftPhases) || 2,
                              advanceEnabled: draftAdvanceEnabled,
                            })
                          }
                          className="h-10 px-5 rounded-md bg-[#1f4f4d] hover:bg-[#173d3b] border border-[#183d3b] text-white text-xs sm:text-sm font-medium inline-flex items-center gap-1.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.12),0_1px_2px_rgba(15,23,42,0.16)] transition-colors cursor-pointer"
                        >
                          <Sparkles className="w-3.5 h-3.5" />
                          <span>Accept Project Request</span>
                        </button>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        <p className="text-xs sm:text-sm text-slate-600">
                          You accepted this project for{' '}
                          <span className="font-semibold text-slate-900">
                            ₹{totalPrice}
                          </span>{' '}
                          across {totalPhases}{' '}
                          {totalPhases === 1 ? 'phase' : 'phases'}.
                        </p>
                        {!activeReq.finalPaid && (
                          <div className="grid grid-cols-2 sm:flex sm:flex-wrap sm:items-end gap-2.5 pt-3 border-t border-slate-200">
                            <div>
                              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                                Project Cost (₹)
                              </label>
                              <input
                                type="number"
                                min={1}
                                value={draftPrice}
                                onChange={(e) => setDraftPrice(e.target.value)}
                                className="w-full sm:w-32 h-9 px-2.5 rounded-md border border-slate-300 bg-white text-xs font-semibold text-slate-900 focus:outline-none focus:border-[#1f4f4d] tabular-nums"
                              />
                            </div>
                            <div>
                              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                                Phases
                              </label>
                              <select
                                value={draftPhases}
                                onChange={(e) => setDraftPhases(e.target.value)}
                                className="w-full sm:w-auto h-9 px-2.5 rounded-md border border-slate-300 bg-white text-xs font-semibold text-slate-900 focus:outline-none focus:border-[#1f4f4d]"
                              >
                                {[1, 2, 3, 4, 5].map((n) => (
                                  <option key={n} value={n}>
                                    {n} {n === 1 ? 'Phase' : 'Phases'}
                                  </option>
                                ))}
                              </select>
                            </div>
                            <button
                              type="button"
                              onClick={() => {
                                handleUpdateRequest(activeReq.id, {
                                  totalPrice: Math.max(1, Number(draftPrice) || 149),
                                  totalPhases: Math.min(
                                    5,
                                    Math.max(1, Number(draftPhases) || 2)
                                  ),
                                });
                                showToast('Updated project cost & phases');
                              }}
                              className="col-span-2 sm:col-span-1 h-9 px-4 rounded-md border border-slate-300 bg-white hover:border-[#1f4f4d] hover:bg-slate-50 text-slate-800 hover:text-[#1f4f4d] text-xs font-semibold transition-colors cursor-pointer"
                            >
                              Save Cost / Phases
                            </button>
                          </div>
                        )}
                      </div>
                    )}
                  </TimelineMilestone>

                  {/* 2. In-App Real-Time Chat (Unlocked on Confirmation) */}
                  <TimelineMilestone
                    stepNumber={2}
                    title="Message Box Open"
                    badgeText={
                      isChatUnlocked ? 'Chat Unlocked' : 'Locked'
                    }
                    done={isChatUnlocked}
                    active={isChatUnlocked && completedPhases === 0}
                  >
                    {!isChatUnlocked ? (
                      <div className="inline-flex items-center gap-2 text-xs text-slate-500 bg-slate-50 border border-slate-200 rounded-md px-3.5 py-2">
                        <Lock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span>
                          In-app chat unlocks automatically when the project request is confirmed.
                        </span>
                      </div>
                    ) : (
                      <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-slate-200 bg-slate-50 px-4 py-3">
                        <p className="text-xs sm:text-sm text-slate-700 leading-relaxed max-w-md">
                          {isFreelancerView
                            ? 'Chat is unlocked — share updates, images, and project files with your client inside Fyvora.'
                            : 'Chat is unlocked — discuss details, share images, and exchange project files inside Fyvora.'}
                        </p>

                        <button
                          type="button"
                          onClick={() => setChatThreadId(activeReq.id)}
                          className="h-9 inline-flex items-center gap-2 px-4 rounded-md bg-[#1f4f4d] hover:bg-[#173d3b] border border-[#183d3b] text-white text-xs sm:text-sm font-medium shadow-[inset_0_1px_0_rgba(255,255,255,0.12),0_1px_2px_rgba(15,23,42,0.16)] transition-colors cursor-pointer shrink-0"
                        >
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0" />
                          <MessageCircle className="w-4 h-4 shrink-0" />
                          <span>Open Chat</span>
                        </button>
                      </div>
                    )}
                  </TimelineMilestone>

                  {/* 3. Project Phase 1 Completed & Multi-Phase Milestones */}
                  <TimelineMilestone
                    stepNumber={3}
                    title={
                      completedPhases >= 1
                        ? `Project Phase 1 Completed (${completedPhases}/${totalPhases})`
                        : `Project Phases (${totalPhases} Total)`
                    }
                    badgeText={
                      !activeReq.requestAccepted
                        ? 'Pending'
                        : allPhasesDone
                          ? 'All Phases Completed'
                          : completedPhases >= 1
                            ? 'Phase 1 Completed'
                            : 'Phase 1 In Progress'
                    }
                    done={completedPhases >= 1}
                    active={activeReq.requestAccepted && completedPhases < totalPhases}
                  >
                    <div className="space-y-3">
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                        {Array.from({ length: totalPhases }).map((_, idx) => {
                          const phaseNum = idx + 1;
                          const isDone =
                            activeReq.requestAccepted && completedPhases >= phaseNum;
                          const isNext =
                            activeReq.requestAccepted &&
                            completedPhases + 1 === phaseNum;
                          return (
                            <div
                              key={phaseNum}
                              className={`flex items-center justify-between gap-2 px-3 py-2.5 rounded-md border text-xs font-medium ${
                                isDone
                                  ? 'bg-emerald-50/70 border-emerald-200 text-emerald-800'
                                  : isNext
                                    ? 'bg-white border-[#1f4f4d]/45 text-slate-900'
                                    : 'bg-slate-50 border-slate-200 text-slate-400'
                              }`}
                            >
                              <span>
                                Phase {phaseNum}
                                {phaseNum === 1 && isDone ? ' Completed' : ''}
                              </span>
                              <span className="text-[10px] font-semibold uppercase tracking-[0.05em]">
                                {isDone ? 'Done' : isNext ? 'Active' : 'Upcoming'}
                              </span>
                            </div>
                          );
                        })}
                      </div>

                      {isFreelancerView &&
                        activeReq.requestAccepted &&
                        completedPhases < totalPhases && (
                          <button
                            type="button"
                            onClick={() => handleCompletePhase(activeReq.id)}
                            className="h-9 px-4 rounded-md bg-[#1f4f4d] hover:bg-[#173d3b] border border-[#183d3b] text-white text-xs font-medium inline-flex items-center gap-1.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.12),0_1px_2px_rgba(15,23,42,0.16)] transition-colors cursor-pointer"
                          >
                            <Check className="w-3.5 h-3.5" />
                            <span>
                              Complete Phase {completedPhases + 1} of {totalPhases}
                            </span>
                          </button>
                        )}
                    </div>
                  </TimelineMilestone>

                  {/* 4. Advance Payment Option (Toggle + Payment & Razorpay Verification Status) */}
                  <TimelineMilestone
                    stepNumber={4}
                    title="Advance Payment"
                    badgeText={
                      !activeReq.advanceEnabled
                        ? 'Optional · Off'
                        : activeReq.advancePaid
                          ? `Paid ₹${deductedAdvance}`
                          : completedPhases >= 1
                            ? 'Payment Not Done'
                            : 'Unlocks After Phase 1'
                    }
                    done={
                      activeReq.advancePaid ||
                      (activeReq.requestAccepted &&
                        !activeReq.advanceEnabled &&
                        completedPhases >= 1)
                    }
                    active={
                      activeReq.requestAccepted &&
                      activeReq.advanceEnabled &&
                      completedPhases >= 1 &&
                      !activeReq.advancePaid
                    }
                  >
                    {isFreelancerView ? (
                      <div className="space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2.5">
                          <span
                            className={`px-2.5 py-1 rounded-md border text-xs font-semibold ${
                              !activeReq.advanceEnabled
                                ? 'bg-slate-50 border-slate-200 text-slate-600'
                                : activeReq.advancePaid
                                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                                  : 'bg-amber-50 border-amber-200 text-amber-800'
                            }`}
                          >
                            {!activeReq.advanceEnabled
                              ? 'Advance Payment: Turned OFF'
                              : activeReq.advancePaid
                                ? `Payment Done · ₹${deductedAdvance}`
                                : 'Payment Not Done'}
                          </span>

                          {!activeReq.advancePaid && !activeReq.finalPaid && (
                            <button
                              type="button"
                              onClick={() => {
                                const nextVal = !draftAdvanceEnabled;
                                setDraftAdvanceEnabled(nextVal);
                                handleUpdateRequest(activeReq.id, {
                                  advanceEnabled: nextVal,
                                });
                                showToast?.(
                                  nextVal
                                    ? 'Advance payment enabled (unlocks after Phase 1)'
                                    : 'Advance payment disabled'
                                );
                              }}
                              className={`px-3 py-1.5 rounded-md border text-xs font-medium inline-flex items-center gap-2 transition-colors cursor-pointer ${
                                draftAdvanceEnabled
                                  ? 'bg-[#f4f8f7] border-[#1f4f4d]/45 text-[#1f4f4d]'
                                  : 'bg-white border-slate-300 text-slate-600'
                              }`}
                            >
                              <span>
                                {draftAdvanceEnabled ? 'Advance: ON' : 'Advance: OFF'}
                              </span>
                              <span
                                className={`w-7 h-4 rounded-full p-0.5 flex items-center transition-colors ${
                                  draftAdvanceEnabled
                                    ? 'bg-[#1f4f4d] justify-end'
                                    : 'bg-slate-300 justify-start'
                                }`}
                              >
                                <span className="w-3 h-3 rounded-full bg-white shadow-sm block" />
                              </span>
                            </button>
                          )}
                        </div>

                        <div className="rounded-md border border-slate-200 bg-slate-50 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                          <span className="inline-flex items-center gap-1.5 text-slate-600 font-medium">
                            <ShieldCheck className="w-3.5 h-3.5 text-[#1f4f4d] shrink-0" />
                            <span>Backend Razorpay Verification:</span>
                          </span>
                          <span className="font-semibold text-[#1f4f4d]">
                            {!activeReq.advanceEnabled
                              ? 'Skipped (Optional)'
                              : activeReq.advancePaid
                                ? 'Paid · Razorpay Verified'
                                : 'Static Preview · Razorpay Pending'}
                          </span>
                        </div>
                      </div>
                    ) : !activeReq.advanceEnabled ? (
                      <p className="text-xs sm:text-sm text-slate-500">
                        Advance payment is turned <span className="font-semibold text-slate-700">OFF</span> by the freelancer. Full project amount applies during final payment.
                      </p>
                    ) : completedPhases < 1 || !activeReq.requestAccepted ? (
                      <div className="inline-flex items-center gap-2 text-xs text-slate-500 bg-slate-50 border border-slate-200 rounded-md px-3.5 py-2">
                        <Lock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span>
                          Advance payment opens once Phase 1 is completed.
                        </span>
                      </div>
                    ) : activeReq.advancePaid ? (
                      <div className="flex flex-wrap items-center justify-between gap-2 rounded-md bg-emerald-50 border border-emerald-200 px-4 py-3 text-xs sm:text-sm">
                        <span className="font-semibold text-emerald-800">
                          Advance Paid: ₹{deductedAdvance}
                        </span>
                        <span className="text-slate-600">
                          Automatically deducted from final payment (Subtotal: ₹{remainingFinal})
                        </span>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        <p className="text-xs text-slate-600">
                          Set your advance payment amount. It will be deducted from the total price (₹{totalPrice}) at final payment.
                        </p>
                        <div className="flex flex-wrap items-center gap-2.5">
                          <div className="h-10 flex items-center rounded-md border border-slate-300 bg-white px-3 focus-within:border-[#1f4f4d] focus-within:ring-2 focus-within:ring-[#1f4f4d]/10">
                            <span className="text-xs font-semibold text-slate-500 mr-1.5">
                              ₹
                            </span>
                            <input
                              type="number"
                              min={1}
                              max={totalPrice}
                              value={advanceInput}
                              onChange={(e) => setAdvanceInput(e.target.value)}
                              aria-label="Advance payment amount"
                              className="w-24 text-sm font-semibold text-slate-900 focus:outline-none tabular-nums"
                            />
                          </div>
                          <button
                            type="button"
                            disabled={clampedAdvanceVal <= 0}
                            onClick={() =>
                              handlePayAdvance(activeReq.id, clampedAdvanceVal)
                            }
                            className="h-10 px-4 rounded-md bg-[#1f4f4d] hover:bg-[#173d3b] border border-[#183d3b] disabled:opacity-50 text-white text-xs sm:text-sm font-medium inline-flex items-center gap-1.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.12),0_1px_2px_rgba(15,23,42,0.16)] transition-colors cursor-pointer"
                          >
                            <CreditCard className="w-4 h-4" />
                            <span>Pay Advance (₹{clampedAdvanceVal})</span>
                          </button>
                        </div>
                        <p className="text-[11px] text-slate-500 tabular-nums">
                          Remaining at final payment: ₹
                          {Math.max(0, totalPrice - clampedAdvanceVal)}
                        </p>
                      </div>
                    )}
                  </TimelineMilestone>

                  {/* 5. Final Payment (Payment Done/Not Done + Backend Razorpay Status + Uiverse Checkout) */}
                  <TimelineMilestone
                    stepNumber={5}
                    title="Final Payment"
                    badgeText={
                      activeReq.finalPaid
                        ? `Payment Done · ₹${displayFinalTotal}`
                        : allPhasesDone
                          ? `Not Paid · Due ₹${finalEstimate.total}`
                          : 'Payment Not Done'
                    }
                    done={activeReq.finalPaid}
                    active={allPhasesDone && !activeReq.finalPaid}
                    isLast={false}
                  >
                    <div className="space-y-4">
                      {isFreelancerView ? (
                        <div className="space-y-3">
                          <div className="rounded-md border border-slate-200 bg-white divide-y divide-slate-200 overflow-hidden text-xs sm:text-sm">
                            <div className="px-4 py-2.5 flex items-center justify-between">
                              <span className="text-slate-600">Project Cost</span>
                              <span className="font-semibold text-slate-900 tabular-nums">
                                {activeReq.requestAccepted ? `₹${totalPrice}` : 'Pending'}
                              </span>
                            </div>
                            <div className="px-4 py-2.5 flex items-center justify-between">
                              <span className="text-slate-600">Less Advance Paid</span>
                              <span className="font-semibold text-[#1f4f4d] tabular-nums">
                                - ₹{deductedAdvance}
                              </span>
                            </div>
                            <div className="px-4 py-2.5 flex items-center justify-between">
                              <span className="text-slate-600">Subtotal</span>
                              <span className="font-semibold text-slate-900 tabular-nums">
                                {activeReq.requestAccepted
                                  ? `₹${Number(activeReq.finalPaid ? activeReq.finalSubtotal ?? finalEstimate.subtotal : finalEstimate.subtotal).toFixed(2)}`
                                  : 'Pending'}
                              </span>
                            </div>
                            <div className="px-4 py-2.5 flex items-center justify-between">
                              <span className="text-slate-600">Platform Fee</span>
                              <span className="font-semibold text-slate-900 tabular-nums">
                                {activeReq.requestAccepted
                                  ? `₹${Number(activeReq.finalPaid ? activeReq.finalPlatformFee ?? finalEstimate.platformFee : finalEstimate.platformFee).toFixed(2)}`
                                  : 'Pending'}
                              </span>
                            </div>
                            <div className="px-4 py-2.5 flex items-center justify-between">
                              <span className="text-slate-600">Tax</span>
                              <span className="font-semibold text-slate-900 tabular-nums">
                                {activeReq.requestAccepted
                                  ? `₹${Number(activeReq.finalPaid ? activeReq.finalTax ?? finalEstimate.tax : finalEstimate.tax).toFixed(2)}`
                                  : 'Pending'}
                              </span>
                            </div>
                            <div className="px-4 py-2.5 flex items-center justify-between bg-[#f4f8f7] font-bold">
                              <span className="text-[#1f4f4d]">
                                {activeReq.finalPaid ? 'Total Paid' : 'Total Due'}
                              </span>
                              <span className="text-[#1f4f4d] tabular-nums">
                                {activeReq.requestAccepted
                                  ? `₹${Number(activeReq.finalPaid ? displayFinalTotal : finalEstimate.total).toFixed(2)}`
                                  : 'Pending'}
                              </span>
                            </div>
                          </div>

                          <div
                            className={`rounded-md border px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs ${
                              activeReq.finalPaid
                                ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                                : 'border-slate-200 bg-slate-50 text-slate-600'
                            }`}
                          >
                            <span className="inline-flex items-center gap-1.5 font-semibold">
                              <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                              <span>
                                {activeReq.finalPaid
                                  ? 'User Payment: Done'
                                  : 'User Payment: Not Done'}
                              </span>
                            </span>
                            <span className="font-semibold">
                              {activeReq.finalPaid
                                ? 'Razorpay Verification Hook Ready'
                                : 'Verify via Backend Razorpay (Pending Payment)'}
                            </span>
                          </div>
                        </div>
                      ) : !allPhasesDone ? (
                        <>
                          <div className="rounded-md border border-slate-200 bg-white divide-y divide-slate-200 overflow-hidden text-xs sm:text-sm">
                            <div className="px-4 py-2.5 flex items-center justify-between">
                              <span className="text-slate-600">Project Cost</span>
                              <span className="font-semibold text-slate-900 tabular-nums">
                                {activeReq.requestAccepted ? `₹${totalPrice}` : 'Pending'}
                              </span>
                            </div>
                            <div className="px-4 py-2.5 flex items-center justify-between">
                              <span className="text-slate-600">
                                Less Advance Payment
                              </span>
                              <span className="font-semibold text-[#1f4f4d] tabular-nums">
                                - ₹{deductedAdvance}
                              </span>
                            </div>
                            <div className="px-4 py-2.5 flex items-center justify-between">
                              <span className="text-slate-600">Subtotal</span>
                              <span className="font-semibold text-slate-900 tabular-nums">
                                {activeReq.requestAccepted
                                  ? `₹${finalEstimate.subtotal.toFixed(2)}`
                                  : 'Pending'}
                              </span>
                            </div>
                            <div className="px-4 py-2.5 flex items-center justify-between">
                              <span className="text-slate-600">Platform Fee</span>
                              <span className="font-semibold text-slate-900 tabular-nums">
                                {activeReq.requestAccepted
                                  ? `₹${finalEstimate.platformFee.toFixed(2)}`
                                  : 'Pending'}
                              </span>
                            </div>
                            <div className="px-4 py-2.5 flex items-center justify-between">
                              <span className="text-slate-600">Tax</span>
                              <span className="font-semibold text-slate-900 tabular-nums">
                                {activeReq.requestAccepted
                                  ? `₹${finalEstimate.tax.toFixed(2)}`
                                  : 'Pending'}
                              </span>
                            </div>
                            <div className="px-4 py-2.5 flex items-center justify-between bg-[#f4f8f7] font-bold">
                              <span className="text-[#1f4f4d]">Total</span>
                              <span className="text-[#1f4f4d] tabular-nums">
                                {activeReq.requestAccepted
                                  ? `₹${finalEstimate.total.toFixed(2)}`
                                  : 'Pending'}
                              </span>
                            </div>
                          </div>

                          <div className="inline-flex items-center gap-2 text-xs text-slate-500">
                            <Lock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            <span>
                              Final payment unlocks once all {totalPhases}{' '}
                              {totalPhases === 1 ? 'phase is' : 'phases are'} completed.
                            </span>
                          </div>
                        </>
                      ) : activeReq.finalPaid ? (
                        <div className="space-y-3">
                          <div className="rounded-md border border-slate-200 bg-white divide-y divide-slate-200 overflow-hidden text-xs sm:text-sm">
                            <div className="px-4 py-2.5 flex items-center justify-between">
                              <span className="text-slate-600">Subtotal</span>
                              <span className="font-semibold text-slate-900 tabular-nums">
                                ₹{Number(activeReq.finalSubtotal ?? finalEstimate.subtotal).toFixed(2)}
                              </span>
                            </div>
                            <div className="px-4 py-2.5 flex items-center justify-between">
                              <span className="text-slate-600">Platform Fee</span>
                              <span className="font-semibold text-slate-900 tabular-nums">
                                ₹{Number(activeReq.finalPlatformFee ?? finalEstimate.platformFee).toFixed(2)}
                              </span>
                            </div>
                            <div className="px-4 py-2.5 flex items-center justify-between">
                              <span className="text-slate-600">Tax</span>
                              <span className="font-semibold text-slate-900 tabular-nums">
                                ₹{Number(activeReq.finalTax ?? finalEstimate.tax).toFixed(2)}
                              </span>
                            </div>
                            <div className="px-4 py-2.5 flex items-center justify-between bg-[#f4f8f7] font-bold">
                              <span className="text-[#1f4f4d]">Total Paid</span>
                              <span className="text-[#1f4f4d] tabular-nums">
                                ₹{displayFinalTotal.toFixed(2)}
                              </span>
                            </div>
                          </div>
                          <p className="text-xs font-semibold text-emerald-800">
                            Final checkout of ₹{displayFinalTotal.toFixed(2)} completed. Your project ZIP download is unlocked below.
                          </p>
                        </div>
                      ) : (
                        <div className="rounded-md border border-[#cde4e1] bg-[#f4f8f7] p-4 space-y-3.5">
                          <div className="flex flex-wrap items-start justify-between gap-3">
                            <div className="space-y-1">
                              <span className="inline-flex items-center px-2 py-0.5 rounded bg-white border border-[#cde4e1] text-[10px] font-semibold uppercase tracking-[0.06em] text-[#1f4f4d]">
                                Payment Bypassed (Temporary)
                              </span>
                              <h4 className="text-sm font-bold text-slate-900">
                                Ready to Complete &amp; Unlock Project ZIP
                              </h4>
                              <p className="text-xs text-slate-600 leading-relaxed max-w-md">
                                {activeReq.hasUploadedZip
                                  ? `Razorpay checkout is bypassed for now. Confirm below to mark this project completed and unlock "${activeReq.zipFileName}" for download.`
                                  : `All phases are complete. Waiting for ${activeReq.freelancerName} to upload the deliverable ZIP archive before completing.`}
                              </p>
                            </div>
                            <div className="text-right shrink-0">
                              <p className="text-[10px] font-semibold uppercase tracking-[0.06em] text-slate-500">
                                Estimated Total
                              </p>
                              <p className="text-lg font-bold text-[#1f4f4d] tabular-nums">
                                ₹{finalEstimate.total.toFixed(2)}
                              </p>
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#d7e8e5]">
                            <span className="text-[11px] text-slate-500">
                              {activeReq.hasUploadedZip
                                ? `Deliverable ready${activeReq.zipSizeBytes ? ` · ${formatBytes(activeReq.zipSizeBytes)}` : ''}`
                                : 'Deliverable ZIP not uploaded yet'}
                            </span>
                            <button
                              type="button"
                              disabled={!activeReq.hasUploadedZip || completingBypass}
                              onClick={async () => {
                                setCompletingBypass(true);
                                try {
                                  await payRequestFinal?.(activeReq.id, finalEstimate);
                                } finally {
                                  setCompletingBypass(false);
                                }
                              }}
                              className="h-10 px-5 rounded-md bg-[#1f4f4d] hover:bg-[#173d3b] border border-[#183d3b] disabled:opacity-45 text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-2 shadow-[inset_0_1px_0_rgba(255,255,255,0.12),0_1px_2px_rgba(15,23,42,0.16)] transition-colors cursor-pointer disabled:cursor-not-allowed"
                            >
                              <Check className="w-4 h-4" />
                              <span>
                                {completingBypass
                                  ? 'Completing...'
                                  : 'Complete & Unlock ZIP'}
                              </span>
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  </TimelineMilestone>

                  {/* 6. Final Timeline Step: Download Your Project / Deliverable ZIP */}
                  <TimelineMilestone
                    stepNumber={6}
                    title="Download Your Project"
                    done={activeReq.finalPaid}
                    isLast
                  >
                    {!activeReq.finalPaid ? (
                      <div className="space-y-3">
                        <div className="rounded-md border border-slate-200 bg-slate-50 p-4 flex flex-wrap items-center justify-between gap-4">
                          <div className="flex items-center gap-3.5 min-w-0">
                            <div className="w-10 h-10 rounded-md bg-white border border-slate-200 text-[#1f4f4d] flex items-center justify-center shrink-0">
                              {activeReq.hasUploadedZip ? (
                                <FileArchive className="w-4 h-4" strokeWidth={2} />
                              ) : (
                                <Lock className="w-4 h-4 text-slate-500" strokeWidth={2} />
                              )}
                            </div>
                            <div className="min-w-0">
                              <p className="text-sm font-bold text-slate-800 truncate">
                                {activeReq.hasUploadedZip
                                  ? activeReq.zipFileName
                                  : 'Project Archive Not Ready'}
                              </p>
                              <p className="text-xs text-slate-500 mt-0.5">
                                {activeReq.hasUploadedZip
                                  ? `${activeReq.zipSizeBytes ? `${formatBytes(activeReq.zipSizeBytes)} · ` : ''}${
                                      isFreelancerView
                                        ? 'Uploaded & ready for client download once completed.'
                                        : 'ZIP uploaded! Complete Step 5 above to unlock download.'
                                    }`
                                  : isFreelancerView
                                    ? 'Upload a .zip (or multiple files to auto-zip, max 25 MB) before project completion.'
                                    : 'Waiting for the freelancer to upload the project ZIP archive.'}
                              </p>
                            </div>
                          </div>

                          <span
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-[11px] font-semibold uppercase tracking-[0.05em] shrink-0 ${
                              activeReq.hasUploadedZip
                                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                                : 'bg-white border-slate-200 text-slate-600'
                            }`}
                          >
                            {activeReq.hasUploadedZip ? (
                              <>
                                <Check className="w-3 h-3" strokeWidth={2.5} />
                                <span>ZIP Ready</span>
                              </>
                            ) : (
                              <>
                                <Lock className="w-3 h-3 text-slate-500" strokeWidth={2} />
                                <span>Locked</span>
                              </>
                            )}
                          </span>
                        </div>

                        {isFreelancerView && activeReq.requestAccepted && (
                          <div className="flex flex-wrap items-center justify-between gap-2.5">
                            <span className="text-xs text-slate-500 truncate">
                              {zipStatusText
                                ? zipStatusText
                                : activeReq.hasUploadedZip
                                  ? `Stored privately: ${activeReq.zipFileName}${
                                      activeReq.zipSizeBytes
                                        ? ` (${formatBytes(activeReq.zipSizeBytes)})`
                                        : ''
                                    }`
                                  : 'Select a .zip or multiple project files (auto-compressed, max 25 MB).'}
                            </span>

                            <div className="flex flex-wrap items-center gap-2 shrink-0">
                              {activeReq.hasUploadedZip && (
                                <button
                                  type="button"
                                  disabled={downloadingZip}
                                  onClick={() => handleDownloadDeliverable(activeReq)}
                                  className="h-9 px-3 rounded-md border border-slate-300 bg-white hover:border-[#1f4f4d] text-xs font-medium text-slate-700 inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50 transition-colors"
                                >
                                  <Download className="w-3.5 h-3.5 text-[#1f4f4d]" />
                                  <span>{downloadingZip ? 'Opening...' : 'Test Download'}</span>
                                </button>
                              )}

                              <label
                                className={`h-9 px-3.5 rounded-md border border-[#183d3b] bg-[#1f4f4d] hover:bg-[#173d3b] text-xs font-medium text-white inline-flex items-center gap-1.5 transition-colors ${
                                  uploadingZip ? 'opacity-60 cursor-wait' : 'cursor-pointer'
                                }`}
                              >
                                <FileArchive className="w-3.5 h-3.5" />
                                <span>
                                  {uploadingZip
                                    ? 'Uploading...'
                                    : activeReq.hasUploadedZip
                                      ? 'Replace ZIP'
                                      : 'Upload Project ZIP'}
                                </span>
                                <input
                                  type="file"
                                  multiple
                                  disabled={uploadingZip}
                                  onChange={handleUploadZip}
                                  className="sr-only"
                                />
                              </label>
                            </div>
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="rounded-md border border-slate-200 bg-[#f4f8f7] p-4 space-y-3.5">
                        {/* Download ZIP Row */}
                        <div className="flex flex-wrap items-center justify-between gap-4">
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="w-10 h-10 rounded-md bg-white border border-slate-200 text-[#1f4f4d] flex items-center justify-center shrink-0">
                              <FileArchive className="w-5 h-5" />
                            </div>
                            <div className="min-w-0">
                              <p className="text-sm font-bold text-slate-900 truncate">
                                {activeReq.zipFileName || 'No ZIP Uploaded'}
                              </p>
                              <p className="text-xs text-slate-600 mt-0.5">
                                {activeReq.hasUploadedZip
                                  ? `${
                                      activeReq.zipSizeBytes
                                        ? `${formatBytes(activeReq.zipSizeBytes)} · `
                                        : ''
                                    }${
                                      activeReq.zipDownloaded
                                        ? 'Downloaded & saved to My Projects'
                                        : 'Complete project archive · Ready to download'
                                    }`
                                  : 'Waiting for freelancer deliverable upload.'}
                              </p>
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-2 shrink-0">
                            {isFreelancerView && (
                              <label
                                className={`h-9 px-3.5 rounded-md border border-slate-300 bg-white hover:border-[#1f4f4d] text-xs font-medium text-slate-700 inline-flex items-center gap-1.5 transition-colors ${
                                  uploadingZip ? 'opacity-60 cursor-wait' : 'cursor-pointer'
                                }`}
                              >
                                <FileArchive className="w-3.5 h-3.5 text-[#1f4f4d]" />
                                <span>{uploadingZip ? 'Uploading...' : 'Replace ZIP'}</span>
                                <input
                                  type="file"
                                  multiple
                                  disabled={uploadingZip}
                                  onChange={handleUploadZip}
                                  className="sr-only"
                                />
                              </label>
                            )}

                            <button
                              type="button"
                              disabled={!activeReq.hasUploadedZip || downloadingZip}
                              onClick={() => handleDownloadDeliverable(activeReq)}
                              className="h-10 px-4 rounded-md bg-[#1f4f4d] hover:bg-[#173d3b] border border-[#183d3b] disabled:opacity-45 text-white text-xs sm:text-sm font-medium inline-flex items-center gap-2 shadow-[inset_0_1px_0_rgba(255,255,255,0.12),0_1px_2px_rgba(15,23,42,0.16)] transition-colors cursor-pointer disabled:cursor-not-allowed shrink-0"
                            >
                              <Download className="w-4 h-4" />
                              <span>
                                {activeReq.zipDownloaded
                                  ? 'Download ZIP Again'
                                  : 'Download ZIP'}
                              </span>
                            </button>
                          </div>
                        </div>

                        {/* Average Rating & Rate Action — Directly Below Download ZIP */}
                        {!isFreelancerView && (() => {
                          const savedRating =
                            myRatingsByFreelancer?.[activeReq.freelancerId]?.rating ??
                            myRatingsByProject?.[activeReq.id]?.rating ??
                            activeReq.ratedByStudent ??
                            null;
                          const avgRating = getFreelancerAvgRating(activeReq);
                          return (
                            <div className="pt-3.5 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
                              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
                                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-white border border-slate-200 font-semibold text-[#1f4f4d] tabular-nums">
                                  <Star className="w-3.5 h-3.5 fill-[#1f4f4d] text-[#1f4f4d]" />
                                  <span>{avgRating} Avg Rating</span>
                                </span>
                                <span>
                                  {savedRating
                                    ? `You rated ${activeReq.freelancerName} ${savedRating}/5`
                                    : `Rate ${activeReq.freelancerName} (starts at 5.0 average)`}
                                </span>
                              </div>

                              {savedRating ? (
                                <span className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md border border-slate-200 bg-white text-xs font-semibold text-[#1f4f4d] tabular-nums shrink-0">
                                  <Star className="w-3.5 h-3.5 fill-[#1f4f4d] text-[#1f4f4d]" />
                                  <span>Rated {savedRating}/5</span>
                                </span>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => setRatingModalOpen(true)}
                                  className="px-4 py-2 rounded-md border border-slate-300 hover:border-[#1f4f4d] bg-white hover:bg-slate-50 text-slate-800 hover:text-[#1f4f4d] text-xs sm:text-sm font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
                                >
                                  <Star className="w-3.5 h-3.5 text-[#1f4f4d]" />
                                  <span>Rate This Freelancer</span>
                                </button>
                              )}
                            </div>
                          );
                        })()}

                      </div>
                    )}
                  </TimelineMilestone>
                </div>
              </div>

              {/* Bottom Closing Card: Completion Status, 40-Min Auto-Terminate Timer, Thanks Note & Terminate Chat Button */}
              {activeReq.finalPaid && (() => {
                const sessionExpiryMs = getSessionExpiryMs(activeReq);
                const remainingMs = sessionExpiryMs
                  ? Math.max(0, sessionExpiryMs - nowMs)
                  : 0;
                const countdownText = formatCountdownMMSS(remainingMs);
                const isConfirming = confirmTerminateBottomId === activeReq.id;

                return (
                  <div className="bg-white border border-emerald-200 rounded-md overflow-hidden shadow-[0_1px_3px_rgba(15,23,42,0.05)]">
                    <span
                      aria-hidden="true"
                      className="h-[3px] w-full bg-gradient-to-r from-[#1f4f4d] via-emerald-500 to-[#1f4f4d] block"
                    />
                    <div className="p-5 sm:p-7 space-y-5">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div className="flex items-start gap-3.5 min-w-0">
                          <div className="w-11 h-11 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center shrink-0">
                            <CheckCircle2 className="w-6 h-6" strokeWidth={2.2} />
                          </div>
                          <div className="min-w-0 space-y-1">
                            <h3 className="text-base sm:text-lg font-bold text-slate-900 tracking-tight">
                              {isFreelancerView
                                ? 'Project Delivered Successfully'
                                : 'Project Received Successfully'}
                            </h3>
                            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                              {isFreelancerView
                                ? `Your deliverable for "${activeReq.projectTitle}" is permanently saved in My Projects.`
                                : `Your project "${activeReq.projectTitle}" is permanently saved inside My Projects for future downloads.`}
                            </p>
                          </div>
                        </div>

                        <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-md bg-amber-50 border border-amber-200 text-amber-900 text-xs font-semibold tabular-nums shrink-0 self-start sm:self-center">
                          <Clock className="w-4 h-4 text-amber-700 shrink-0" />
                          <span>Auto-terminates in {countdownText}</span>
                        </div>
                      </div>

                      <div className="rounded-md border border-slate-200 bg-[#f7faf9] px-4 py-4 sm:px-5 text-center space-y-1.5">
                        <p className="text-sm sm:text-base font-bold text-[#1f4f4d] tracking-tight">
                          Thanks for reaching out to FYVORA
                        </p>
                        <p className="text-xs text-slate-600 leading-relaxed max-w-xl mx-auto">
                          This session will terminate automatically in{' '}
                          <span className="font-semibold text-slate-900 tabular-nums">
                            {countdownText}
                          </span>{' '}
                          (40-minute window). Once terminated, this card and timeline will be removed from both sides, while your completed record stays safe in{' '}
                          <span className="font-semibold text-slate-900">My Projects</span>.
                        </p>
                      </div>

                      <div className="pt-4 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <p className="text-xs text-slate-500">
                          All done? Either you or {peerNameDetail} can terminate this session now.
                        </p>

                        {isConfirming ? (
                          <div className="flex flex-wrap items-center gap-2 shrink-0">
                            <button
                              type="button"
                              disabled={terminatingBottom}
                              onClick={() => setConfirmTerminateBottomId(null)}
                              className="h-9 px-3.5 rounded-md border border-slate-300 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 cursor-pointer"
                            >
                              Cancel
                            </button>
                            <button
                              type="button"
                              disabled={terminatingBottom}
                              onClick={async () => {
                                setTerminatingBottom(true);
                                try {
                                  const ok = await onTerminateChat?.(activeReq.id);
                                  if (ok) {
                                    setConfirmTerminateBottomId(null);
                                    setActiveView('list');
                                  }
                                } finally {
                                  setTerminatingBottom(false);
                                }
                              }}
                              className="h-9 px-4 rounded-md bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                            >
                              <Ban className="w-3.5 h-3.5" />
                              <span>
                                {terminatingBottom ? 'Terminating...' : 'Confirm Terminate'}
                              </span>
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmTerminateBottomId(activeReq.id)}
                            className="h-10 px-5 rounded-md border border-rose-300 bg-white hover:bg-rose-50 text-rose-700 text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer shrink-0"
                          >
                            <Ban className="w-4 h-4 shrink-0" />
                            <span>Terminate Session &amp; Chat</span>
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })()}
          </section>
          );
        })()}
      </div>

      <LiveChatModal
        isOpen={Boolean(chatTargetReq && chatTargetReq.requestAccepted)}
        onClose={() => setChatThreadId(null)}
        threadId={chatTargetReq?.id}
        currentUserId={currentUserId}
        peerUserId={
          isFreelancerView
            ? chatTargetReq?.studentId || ''
            : chatTargetReq?.freelancerUserId || ''
        }
        peerName={
          isFreelancerView
            ? chatTargetReq?.studentName || 'Client'
            : chatTargetReq?.freelancerName || 'Freelancer'
        }
        peerAvatar={
          isFreelancerView
            ? chatTargetReq?.studentAvatar || ''
            : freelancers.find((f) => f.id === chatTargetReq?.freelancerId)?.avatar ||
              chatTargetReq?.freelancerAvatar ||
              ''
        }
        peerLastSeen={
          isFreelancerView
            ? chatTargetReq?.studentLastSeen || ''
            : chatTargetReq?.freelancerLastSeen || ''
        }
        isOnline={
          isFreelancerView
            ? Boolean(chatTargetReq?.studentOnline)
            : Boolean(chatTargetReq?.freelancerOnline)
        }
        isProjectCompleted={Boolean(chatTargetReq?.finalPaid)}
        isChatTerminated={Boolean(chatTargetReq?.chatTerminated)}
        chatTerminatedByRole={chatTargetReq?.chatTerminatedByRole || null}
        onTerminateChat={onTerminateChat}
        onReadThread={onMarkThreadRead}
        showToast={showToast}
      />

      <RateFreelancerModal
        isOpen={ratingModalOpen && Boolean(activeReq)}
        freelancerName={activeReq?.freelancerName}
        projectTitle={activeReq?.projectTitle}
        isBusy={ratingBusy}
        onClose={() => setRatingModalOpen(false)}
        onSubmit={async ({ rating, reviewText }) => {
          if (!activeReq || !onSubmitFreelancerRating) return;
          setRatingBusy(true);
          try {
            const result = await onSubmitFreelancerRating({
              freelancerId: activeReq.freelancerId,
              projectRef: activeReq.id,
              rating,
              reviewText,
            });
            if (result?.ok) {
              setRatingModalOpen(false);
            }
          } finally {
            setRatingBusy(false);
          }
        }}
      />
    </main>
  );
}
