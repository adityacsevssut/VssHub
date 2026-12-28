'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Clock,
  CreditCard,
  Download,
  FileArchive,
  Lock,
  MessagesSquare,
  ShieldCheck,
  Sparkles,
  Star,
  Trash2,
} from 'lucide-react';
import BackButton from '@/components/common/BackButton';
import FinalCheckoutCard, {
  computeFinalCheckoutBreakdown,
} from '@/components/account/FinalCheckoutCard';
import RateFreelancerModal from '@/components/modals/RateFreelancerModal';
import { FREELANCER_RESPONSE_OPTIONS } from '@/data/categories';
import { triggerProjectZipDownload } from '@/utils/zipBuilder';

function TelegramIcon({ className = 'w-4 h-4' }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M9.78 18.65l.28-4.23 7.68-6.92c.34-.31-.07-.46-.52-.19L7.74 13.3 3.64 12c-.88-.25-.89-.86.2-1.3l15.97-6.16c.73-.33 1.43.18 1.15 1.3l-2.72 12.81c-.19.91-.74 1.13-1.5.71L12.6 16.3l-1.99 1.93c-.23.23-.42.42-.83.42z" />
    </svg>
  );
}

function LinkedInIcon({ className = 'w-4 h-4' }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z" />
    </svg>
  );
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
          className={`absolute left-[13px] top-7 bottom-0 w-[1.5px] ${
            done ? 'bg-[#5cbdb9]' : 'bg-[#dceae8]'
          }`}
        />
      )}

      <span
        aria-hidden="true"
        className={`absolute left-0 top-0.5 w-7 h-7 rounded-full border flex items-center justify-center text-xs font-bold transition-colors ${
          done
            ? 'bg-[#2f7572] border-[#2f7572] text-white'
            : active
              ? 'bg-[#ebf6f5] border-[#2f7572] text-[#2f7572]'
              : 'bg-white border-[#cde4e1] text-slate-400'
        }`}
      >
        {done ? <Check className="w-3.5 h-3.5" strokeWidth={2.5} /> : stepNumber}
      </span>

      <div
        className={`rounded-xl border p-4 sm:p-5 transition-colors ${
          done
            ? 'bg-white border-[#cfe5e2]'
            : active
              ? 'bg-[#fafdfd] border-[#5cbdb9]/70'
              : 'bg-[#fcfefe] border-[#e7f0ef]'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-slate-900">{title}</h3>
          {badgeText && (
            <span
              className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                done
                  ? 'bg-[#ebf6f5] text-[#2f7572]'
                  : active
                    ? 'bg-[#fbe3e8] text-[#2f7572]'
                    : 'bg-slate-100 text-slate-500'
              }`}
            >
              {badgeText}
            </span>
          )}
        </div>
        {children && <div className="mt-3">{children}</div>}
      </div>
    </div>
  );
}

export default function FreelancersChatView({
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
  showToast,
}) {
  const [selectedReqId, setSelectedReqId] = useState(
    freelancerRequests[0]?.id || null
  );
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
      freelancerRequests.find((r) => r.id === selectedReqId) ||
      freelancerRequests[0] ||
      null,
    [freelancerRequests, selectedReqId]
  );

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

  const handleUploadZip = (e) => {
    const file = e.target.files?.[0];
    if (!file || !activeReq) return;
    const reader = new FileReader();
    reader.onload = () => {
      updateFreelancerRequest(activeReq.id, {
        zipFileName: file.name,
        zipDataUrl: typeof reader.result === 'string' ? reader.result : '',
      });
      showToast(`Deliverable attached: ${file.name}`);
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  return (
    <main className="flex-1 bg-[#f7faf9] pb-16">
      {/* Flush Editorial Top Header */}
      <div className="bg-white border-b border-[#e2ecea]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-7 flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-3">
            <BackButton
              onClick={goBackHome}
              label={backLabel}
              variant="box"
            />
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#5cbdb9]">
                {isFreelancerView ? 'Freelancer Workspace' : 'Project Workspace'}
              </p>
              <h1 className="text-xl sm:text-2xl font-bold text-slate-900 mt-0.5">
                {isFreelancerView ? 'Client Chat' : 'Freelancers (Chat)'}
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 mt-1">
                {isFreelancerView
                  ? 'Manage incoming client requests, set project cost and phases, toggle advance payment, and deliver final ZIP archives.'
                  : 'Track project acceptance, Telegram or LinkedIn communication, phases, payments, and final ZIP delivery.'}
              </p>
            </div>
          </div>

          <div className="flex flex-col items-start sm:items-end gap-2.5">
            {isFreelancerView && (
              <div className="flex flex-wrap items-center gap-1.5 bg-[#f4fbfa] border border-[#dceae8] rounded-xl p-1.5 shadow-[0_2px_10px_-6px_rgba(47,117,114,0.2)]">
                <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white text-[#2f7572] border border-[#cfe2df] text-[11px] font-semibold">
                  <span className="w-1.5 h-1.5 rounded-full shrink-0 bg-emerald-500" />
                  <span>On Campus</span>
                </div>
                <div className="inline-flex items-center gap-1 pl-2 pr-1.5 py-1 rounded-lg bg-white border border-[#dceae8] text-[11px] font-semibold text-[#2f7572]">
                  <Clock className="w-3 h-3 shrink-0 text-[#2f7572]" />
                  <span>Replies</span>
                  <select
                    aria-label="Typical reply time"
                    value={freelancerResponseTime}
                    onChange={(e) =>
                      onUpdateAvailability?.({
                        status: freelancerStatus,
                        responseTime: e.target.value,
                      })
                    }
                    className="bg-transparent text-[#2f7572] font-semibold focus:outline-none cursor-pointer"
                  >
                    {FREELANCER_RESPONSE_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            )}

            {freelancerRequests.length > 0 && (
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#ebf6f5] border border-[#dceae8] text-xs font-semibold text-[#2f7572]">
                <MessagesSquare className="w-3.5 h-3.5" />
                <span>
                  {freelancerRequests.length}{' '}
                  {freelancerRequests.length === 1 ? 'Active Thread' : 'Active Threads'}
                </span>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-7 sm:py-9">
        {freelancerRequests.length === 0 || !activeReq ? (
          <div className="bg-white border border-[#dceae8] rounded-2xl p-10 sm:p-14 text-center max-w-2xl mx-auto shadow-[0_10px_30px_-24px_rgba(47,117,114,0.2)]">
            <div className="w-12 h-12 rounded-2xl bg-[#ebf6f5] border border-[#dceae8] text-[#2f7572] flex items-center justify-center mx-auto">
              <MessagesSquare className="w-5 h-5" />
            </div>
            <h2 className="mt-4 text-base sm:text-lg font-bold text-slate-900">
              {isFreelancerView
                ? 'No Client Requests Yet'
                : 'No Project Requests Yet'}
            </h2>
            <p className="mt-1.5 text-xs sm:text-sm text-slate-500 max-w-md mx-auto leading-relaxed">
              {isFreelancerView
                ? 'Incoming project requests sent by students will appear here so you can quote costs, manage phases, and upload final ZIP deliverables.'
                : 'Send a custom request from any freelancer card to track request acceptance, Telegram or LinkedIn chat, milestone phases, payments, and project download here.'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left Thread Sidebar */}
            <aside className="lg:col-span-4 space-y-3">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400 px-1">
                {isFreelancerView
                  ? `Client Requests (${freelancerRequests.length})`
                  : `Requests (${freelancerRequests.length})`}
              </p>
              <div className="space-y-2.5">
                {freelancerRequests.map((req) => {
                  const isSelected = req.id === activeReq.id;
                  const statusLabel = req.finalPaid
                    ? 'Ready to Download'
                    : req.requestAccepted
                      ? `Phase ${Math.min(req.completedPhases || 0, req.totalPhases)}/${req.totalPhases}`
                      : 'Pending Acceptance';
                  const counterpartyName = isFreelancerView
                    ? req.studentName || 'Student'
                    : req.freelancerName || 'Freelancer';
                  const initial = (counterpartyName[0] || 'F').toUpperCase();
                  return (
                    <button
                      key={req.id}
                      type="button"
                      onClick={() => setSelectedReqId(req.id)}
                      className={`w-full text-left rounded-xl border p-3.5 transition-all cursor-pointer ${
                        isSelected
                          ? 'bg-white border-[#2f7572] ring-2 ring-[#2f7572]/10 shadow-sm'
                          : 'bg-white border-[#dceae8] hover:border-[#5cbdb9]'
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <div className="w-10 h-10 rounded-full bg-[#ebf6f5] border border-[#dceae8] text-[#2f7572] font-bold text-sm flex items-center justify-center shrink-0">
                          {initial}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-sm font-bold text-slate-900 truncate">
                              {req.projectTitle}
                            </p>
                            <span className="text-xs font-bold text-[#2f7572] shrink-0 tabular-nums">
                              {req.requestAccepted
                                ? `₹${req.totalPrice}`
                                : `From ₹${req.startingPrice ?? req.totalPrice}`}
                            </span>
                          </div>
                          <p className="text-xs text-slate-500 truncate mt-0.5">
                            {isFreelancerView
                              ? `Client: ${counterpartyName}`
                              : `${req.freelancerName} · ${req.freelancerDomain}`}
                          </p>
                          <div className="mt-2 flex items-center justify-between gap-2">
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                                req.finalPaid
                                  ? 'bg-[#ebf6f5] text-[#2f7572]'
                                  : req.requestAccepted
                                    ? 'bg-[#fbe3e8] text-[#2f7572]'
                                    : 'bg-slate-100 text-slate-600'
                              }`}
                            >
                              {statusLabel}
                            </span>
                            <span className="text-[11px] text-slate-400">
                              {req.createdAt}
                            </span>
                          </div>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </aside>

            {/* Right Workspace & Classic Timeline */}
            <section className="lg:col-span-8 space-y-6">
              {/* Project Overview Header Card */}
              <div className="bg-white border border-[#dceae8] rounded-2xl p-5 sm:p-6 shadow-[0_12px_32px_-26px_rgba(47,117,114,0.22)]">
                <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-[#edf4f3]">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#ebf6f5] text-[#2f7572] text-[11px] font-semibold">
                        {activeReq.freelancerDomain}
                      </span>
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#fafdfd] border border-[#dceae8] text-slate-800 text-[11px] font-semibold tabular-nums">
                        <Star className="w-3 h-3 fill-[#2f7572] text-[#2f7572]" />
                        <span>{getFreelancerAvgRating(activeReq)} Avg Rating</span>
                      </span>
                    </div>
                    <h2 className="text-lg sm:text-xl font-bold text-slate-900 mt-1.5">
                      {activeReq.projectTitle}
                    </h2>
                    <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                      {isFreelancerView ? (
                        <>
                          Client:{' '}
                          <span className="font-semibold text-slate-800">
                            {activeReq.studentName || 'Student'}
                          </span>
                          {activeReq.studentEmail
                            ? ` (${activeReq.studentEmail})`
                            : ''}
                        </>
                      ) : (
                        <>
                          Assigned to{' '}
                          <span className="font-semibold text-slate-800">
                            {activeReq.freelancerName}
                          </span>{' '}
                          · {activeReq.freelancerCollege} ({activeReq.freelancerBranch})
                        </>
                      )}
                    </p>
                  </div>

                  <span
                    className={`px-3 py-1 rounded-full text-xs font-semibold shrink-0 ${
                      activeReq.finalPaid
                        ? 'bg-[#2f7572] text-white'
                        : activeReq.requestAccepted
                          ? 'bg-[#ebf6f5] text-[#2f7572] border border-[#cde4e1]'
                          : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {activeReq.finalPaid
                      ? 'Project Completed'
                      : activeReq.requestAccepted
                        ? 'In Progress'
                        : 'Pending Acceptance'}
                  </span>
                </div>

                {activeReq.requirement && (
                  <p className="mt-3.5 text-xs sm:text-sm text-slate-600 bg-[#fafdfd] border border-[#edf4f3] rounded-xl px-4 py-3 leading-relaxed">
                    <span className="font-semibold text-slate-800">Brief:</span>{' '}
                    {activeReq.requirement}
                  </p>
                )}

                <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
                  <div className="rounded-xl border border-[#edf4f3] bg-[#fafdfd] p-3">
                    <p className="text-[11px] font-medium text-slate-500">
                      Starting Price
                    </p>
                    <p className="text-base font-bold text-slate-900 mt-0.5 tabular-nums">
                      ₹{startingPrice}
                    </p>
                  </div>
                  <div className="rounded-xl border border-[#edf4f3] bg-[#fafdfd] p-3">
                    <p className="text-[11px] font-medium text-slate-500">
                      Project Cost
                    </p>
                    <p className="text-base font-bold text-slate-900 mt-0.5 tabular-nums">
                      {activeReq.requestAccepted ? `₹${totalPrice}` : 'Pending'}
                    </p>
                  </div>
                  <div className="rounded-xl border border-[#edf4f3] bg-[#fafdfd] p-3">
                    <p className="text-[11px] font-medium text-slate-500">
                      Phases
                    </p>
                    <p className="text-base font-bold text-[#2f7572] mt-0.5 tabular-nums">
                      {activeReq.requestAccepted
                        ? `${completedPhases} / ${totalPhases}`
                        : 'Pending'}
                    </p>
                  </div>
                  <div className="rounded-xl border border-[#edf4f3] bg-[#fafdfd] p-3">
                    <p className="text-[11px] font-medium text-slate-500">
                      Advance Paid
                    </p>
                    <p className="text-base font-bold text-slate-900 mt-0.5 tabular-nums">
                      {activeReq.advancePaid
                        ? `₹${deductedAdvance}`
                        : activeReq.advanceEnabled
                          ? 'Pending'
                          : 'Optional Off'}
                    </p>
                  </div>
                  <div className="col-span-2 sm:col-span-1 rounded-xl border border-[#edf4f3] bg-[#ebf6f5]/60 p-3">
                    <p className="text-[11px] font-medium text-[#2f7572]">
                      Final Payable
                    </p>
                    <p className="text-base font-bold text-[#2f7572] mt-0.5 tabular-nums">
                      {activeReq.finalPaid
                        ? 'Paid'
                        : activeReq.requestAccepted
                          ? `₹${finalEstimate.total}`
                          : 'Pending'}
                    </p>
                  </div>
                </div>
              </div>

              {/* Classic Connected Vertical Project Timeline */}
              <div className="bg-white border border-[#dceae8] rounded-2xl p-5 sm:p-7 shadow-[0_12px_32px_-26px_rgba(47,117,114,0.2)]">
                <div className="flex items-center justify-between gap-2 pb-4 mb-6 border-b border-[#edf4f3]">
                  <h2 className="text-base font-bold text-slate-900">
                    Project Timeline
                  </h2>
                  <span className="text-xs text-slate-500">
                    Step-by-step progress & payments
                  </span>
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
                              className="w-full px-3 py-2 rounded-lg border border-[#cfe2df] bg-white text-sm text-slate-900 focus:outline-none focus:border-[#2f7572]"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-semibold text-slate-700 mb-1">
                              Number of Phases
                            </label>
                            <select
                              value={draftPhases}
                              onChange={(e) => setDraftPhases(e.target.value)}
                              className="w-full px-3 py-2 rounded-lg border border-[#cfe2df] bg-white text-sm text-slate-900 focus:outline-none focus:border-[#2f7572]"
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
                              className={`w-full px-3 py-2 rounded-lg border text-xs font-semibold flex items-center justify-between transition-colors cursor-pointer ${
                                draftAdvanceEnabled
                                  ? 'bg-[#ebf6f5] border-[#5cbdb9] text-[#2f7572]'
                                  : 'bg-white border-[#cfe2df] text-slate-600'
                              }`}
                            >
                              <span>
                                {draftAdvanceEnabled ? 'Advance: ON' : 'Advance: OFF'}
                              </span>
                              <span
                                className={`w-8 h-[18px] rounded-full p-0.5 flex items-center transition-colors ${
                                  draftAdvanceEnabled
                                    ? 'bg-[#2f7572] justify-end'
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
                            acceptFreelancerRequest(activeReq.id, {
                              totalPrice: Number(draftPrice) || 149,
                              totalPhases: Number(draftPhases) || 2,
                              advanceEnabled: draftAdvanceEnabled,
                            })
                          }
                          className="px-5 py-2.5 rounded-full bg-[#2f7572] hover:bg-[#245e5b] text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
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
                          <div className="flex flex-wrap items-end gap-2.5 pt-2 border-t border-[#eef5f4]">
                            <div>
                              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                                Project Cost (₹)
                              </label>
                              <input
                                type="number"
                                min={1}
                                value={draftPrice}
                                onChange={(e) => setDraftPrice(e.target.value)}
                                className="w-28 px-2.5 py-1.5 rounded-lg border border-[#cfe2df] bg-white text-xs font-semibold text-slate-900 focus:outline-none focus:border-[#2f7572]"
                              />
                            </div>
                            <div>
                              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                                Phases
                              </label>
                              <select
                                value={draftPhases}
                                onChange={(e) => setDraftPhases(e.target.value)}
                                className="px-2.5 py-1.5 rounded-lg border border-[#cfe2df] bg-white text-xs font-semibold text-slate-900 focus:outline-none focus:border-[#2f7572]"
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
                                updateFreelancerRequest(activeReq.id, {
                                  totalPrice: Math.max(1, Number(draftPrice) || 149),
                                  totalPhases: Math.min(
                                    5,
                                    Math.max(1, Number(draftPhases) || 2)
                                  ),
                                });
                                showToast('Updated project cost & phases');
                              }}
                              className="px-3.5 py-1.5 rounded-full border border-[#cfe2df] bg-white hover:border-[#2f7572] text-[#2f7572] text-xs font-semibold transition-colors cursor-pointer"
                            >
                              Save Cost / Phases
                            </button>
                          </div>
                        )}
                      </div>
                    )}
                  </TimelineMilestone>

                  {/* 2. Message Box Open (Telegram & LinkedIn) */}
                  <TimelineMilestone
                    stepNumber={2}
                    title="Message Box Open"
                    badgeText={
                      activeReq.requestAccepted ? 'Communication Unlocked' : 'Locked'
                    }
                    done={activeReq.requestAccepted}
                    active={activeReq.requestAccepted && completedPhases === 0}
                  >
                    {!activeReq.requestAccepted ? (
                      <div className="inline-flex items-center gap-2 text-xs text-slate-500 bg-white border border-[#e7f0ef] rounded-lg px-3 py-2">
                        <Lock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span>
                          Telegram and LinkedIn chat unlock when the freelancer accepts your request.
                        </span>
                      </div>
                    ) : (
                      <div className="space-y-3.5">
                        <div className="rounded-xl border border-[#cde4e1] bg-[#ebf6f5]/75 px-4 py-3 text-xs sm:text-sm font-semibold text-[#2f7572]">
                          {isFreelancerView
                            ? 'Communication is open — your client can now reach you via Telegram or LinkedIn.'
                            : 'Now you can chat with your freelancer efficiently using both Telegram or LinkedIn.'}
                        </div>

                        <div className="flex flex-wrap items-center gap-2.5">
                          <a
                            href={activeReq.telegramUrl || 'https://t.me'}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label="Chat on Telegram"
                            className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-[#cde4e1] bg-white hover:border-[#2f7572] hover:bg-[#ebf6f5] text-xs font-semibold text-[#2f7572] transition-colors"
                          >
                            <TelegramIcon className="w-4 h-4 text-[#229ED9]" />
                            <span>Telegram</span>
                          </a>
                          <a
                            href={activeReq.linkedinUrl || 'https://www.linkedin.com'}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label="Connect on LinkedIn"
                            className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-[#cde4e1] bg-white hover:border-[#2f7572] hover:bg-[#ebf6f5] text-xs font-semibold text-[#2f7572] transition-colors"
                          >
                            <LinkedInIcon className="w-4 h-4 text-[#0A66C2]" />
                            <span>LinkedIn</span>
                          </a>
                        </div>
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
                              className={`flex items-center justify-between gap-2 px-3 py-2 rounded-lg border text-xs font-medium ${
                                isDone
                                  ? 'bg-[#ebf6f5] border-[#5cbdb9] text-[#2f7572]'
                                  : isNext
                                    ? 'bg-white border-[#2f7572]/40 text-slate-800'
                                    : 'bg-white border-[#e7f0ef] text-slate-400'
                              }`}
                            >
                              <span>
                                Phase {phaseNum}
                                {phaseNum === 1 && isDone ? ' Completed' : ''}
                              </span>
                              <span className="text-[11px] font-semibold">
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
                            onClick={() => completeNextRequestPhase(activeReq.id)}
                            className="px-4 py-2 rounded-full bg-[#fbe3e8] hover:bg-[#f5cdd7] text-[#2f7572] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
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
                            className={`px-3 py-1 rounded-full text-xs font-semibold ${
                              !activeReq.advanceEnabled
                                ? 'bg-slate-100 text-slate-600'
                                : activeReq.advancePaid
                                  ? 'bg-[#ebf6f5] text-[#2f7572] border border-[#cde4e1]'
                                  : 'bg-[#fbe3e8]/80 text-[#2f7572]'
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
                                updateFreelancerRequest(activeReq.id, {
                                  advanceEnabled: nextVal,
                                });
                                showToast(
                                  nextVal
                                    ? 'Advance payment enabled (unlocks after Phase 1)'
                                    : 'Advance payment disabled'
                                );
                              }}
                              className={`px-3 py-1.5 rounded-full border text-xs font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer ${
                                draftAdvanceEnabled
                                  ? 'bg-[#ebf6f5] border-[#5cbdb9] text-[#2f7572]'
                                  : 'bg-white border-[#cfe2df] text-slate-600'
                              }`}
                            >
                              <span>
                                {draftAdvanceEnabled ? 'Advance: ON' : 'Advance: OFF'}
                              </span>
                              <span
                                className={`w-7 h-4 rounded-full p-0.5 flex items-center transition-colors ${
                                  draftAdvanceEnabled
                                    ? 'bg-[#2f7572] justify-end'
                                    : 'bg-slate-300 justify-start'
                                }`}
                              >
                                <span className="w-3 h-3 rounded-full bg-white shadow-sm block" />
                              </span>
                            </button>
                          )}
                        </div>

                        <div className="rounded-lg border border-[#e5efed] bg-[#fafdfd] px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                          <span className="inline-flex items-center gap-1.5 text-slate-600 font-medium">
                            <ShieldCheck className="w-3.5 h-3.5 text-[#2f7572] shrink-0" />
                            <span>Backend Razorpay Verification:</span>
                          </span>
                          <span className="font-semibold text-[#2f7572]">
                            {!activeReq.advanceEnabled
                              ? 'Skipped (Optional)'
                              : activeReq.advancePaid
                                ? 'Paid · Razorpay Verification Ready'
                                : completedPhases < 1
                                  ? 'Awaiting Phase 1 & Client Payment'
                                  : 'Pending Client Razorpay Payment'}
                          </span>
                        </div>
                      </div>
                    ) : !activeReq.advanceEnabled ? (
                      <p className="text-xs sm:text-sm text-slate-500">
                        Advance payment is turned <span className="font-semibold text-slate-700">OFF</span> by the freelancer. Full project amount applies during final payment.
                      </p>
                    ) : completedPhases < 1 || !activeReq.requestAccepted ? (
                      <div className="inline-flex items-center gap-2 text-xs text-slate-500 bg-white border border-[#e7f0ef] rounded-lg px-3 py-2">
                        <Lock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span>
                          Advance payment opens once Phase 1 is completed.
                        </span>
                      </div>
                    ) : activeReq.advancePaid ? (
                      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#ebf6f5] border border-[#cde4e1] px-4 py-3 text-xs sm:text-sm">
                        <span className="font-semibold text-[#2f7572]">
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
                          <div className="flex items-center rounded-full border border-[#cfe2df] bg-white px-3.5 py-2 focus-within:border-[#2f7572]">
                            <span className="text-xs font-bold text-[#2f7572] mr-1.5">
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
                              payRequestAdvance(activeReq.id, clampedAdvanceVal)
                            }
                            className="px-5 py-2 rounded-full bg-[#fbe3e8] hover:bg-[#f5cdd7] disabled:opacity-50 text-[#2f7572] text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                          >
                            <CreditCard className="w-4 h-4" />
                            <span>Pay Advance (₹{clampedAdvanceVal})</span>
                          </button>
                        </div>
                        <p className="text-[11px] text-slate-500">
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
                          <div className="rounded-xl border border-[#e5efed] bg-[#fafdfd] divide-y divide-[#edf4f3] text-xs sm:text-sm">
                            <div className="px-4 py-2.5 flex items-center justify-between">
                              <span className="text-slate-600">Project Cost</span>
                              <span className="font-semibold text-slate-900 tabular-nums">
                                {activeReq.requestAccepted ? `₹${totalPrice}` : 'Pending'}
                              </span>
                            </div>
                            <div className="px-4 py-2.5 flex items-center justify-between">
                              <span className="text-slate-600">Less Advance Paid</span>
                              <span className="font-semibold text-[#2f7572] tabular-nums">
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
                            <div className="px-4 py-2.5 flex items-center justify-between bg-[#ebf6f5]/50 font-bold">
                              <span className="text-[#2f7572]">
                                {activeReq.finalPaid ? 'Total Paid' : 'Total Due'}
                              </span>
                              <span className="text-[#2f7572] tabular-nums">
                                {activeReq.requestAccepted
                                  ? `₹${Number(activeReq.finalPaid ? displayFinalTotal : finalEstimate.total).toFixed(2)}`
                                  : 'Pending'}
                              </span>
                            </div>
                          </div>

                          <div
                            className={`rounded-lg border px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs ${
                              activeReq.finalPaid
                                ? 'border-[#cde4e1] bg-[#ebf6f5]/75 text-[#2f7572]'
                                : 'border-[#e5efed] bg-[#fafdfd] text-slate-600'
                            }`}
                          >
                            <span className="inline-flex items-center gap-1.5 font-semibold">
                              <ShieldCheck className="w-3.5 h-3.5 text-[#2f7572] shrink-0" />
                              <span>
                                {activeReq.finalPaid
                                  ? 'User Payment: Done'
                                  : 'User Payment: Not Done'}
                              </span>
                            </span>
                            <span className="font-semibold text-[#2f7572]">
                              {activeReq.finalPaid
                                ? 'Razorpay Verification Hook Ready'
                                : 'Verify via Backend Razorpay (Pending Payment)'}
                            </span>
                          </div>
                        </div>
                      ) : !allPhasesDone ? (
                        <>
                          <div className="rounded-xl border border-[#e5efed] bg-[#fafdfd] divide-y divide-[#edf4f3] text-xs sm:text-sm">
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
                              <span className="font-semibold text-[#2f7572] tabular-nums">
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
                            <div className="px-4 py-2.5 flex items-center justify-between bg-[#ebf6f5]/50 font-bold">
                              <span className="text-[#2f7572]">Total</span>
                              <span className="text-[#2f7572] tabular-nums">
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
                          <div className="rounded-xl border border-[#e5efed] bg-[#fafdfd] divide-y divide-[#edf4f3] text-xs sm:text-sm">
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
                            <div className="px-4 py-2.5 flex items-center justify-between bg-[#ebf6f5]/50 font-bold">
                              <span className="text-[#2f7572]">Total Paid</span>
                              <span className="text-[#2f7572] tabular-nums">
                                ₹{displayFinalTotal.toFixed(2)}
                              </span>
                            </div>
                          </div>
                          <p className="text-xs font-semibold text-[#2f7572]">
                            Final checkout of ₹{displayFinalTotal.toFixed(2)} completed. Your project ZIP download is unlocked below.
                          </p>
                        </div>
                      ) : (
                        <div className="pt-1 flex justify-center sm:justify-start">
                          <FinalCheckoutCard
                            studentName={activeReq.studentName || 'Fyvora Student'}
                            projectTitle={activeReq.projectTitle}
                            freelancerName={activeReq.freelancerName}
                            totalPrice={totalPrice}
                            deductedAdvance={deductedAdvance}
                            onShowToast={showToast}
                            onCheckout={(summary) =>
                              payRequestFinal(activeReq.id, summary)
                            }
                          />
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
                        <div className="rounded-xl border border-[#dceae8] bg-gradient-to-br from-[#fafdfd] via-white to-[#f4fbfa] p-4 flex flex-wrap items-center justify-between gap-4">
                          <div className="flex items-center gap-3.5 min-w-0">
                            <div className="fyvora-lock-shine w-10 h-10 rounded-xl bg-gradient-to-br from-[#ebf6f5] to-[#dff0ee] border border-[#b9dcd8] text-[#2f7572] flex items-center justify-center shrink-0 shadow-sm">
                              <Lock className="w-4 h-4" strokeWidth={2.2} />
                            </div>
                            <div className="min-w-0">
                              <p className="text-sm font-bold text-slate-800">
                                Project Archive Locked
                              </p>
                              <p className="text-xs text-slate-500 mt-0.5">
                                {isFreelancerView
                                  ? 'Client download unlocks once backend Razorpay confirms final payment.'
                                  : 'Complete your final payment above to unlock the project ZIP download.'}
                              </p>
                            </div>
                          </div>

                          <span className="fyvora-lock-shine inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-gradient-to-r from-[#ebf6f5] via-white to-[#fbe3e8]/65 border border-[#b9dcd8] text-xs font-semibold text-[#2f7572] shadow-[0_2px_10px_-4px_rgba(47,117,114,0.35)] shrink-0">
                            <Lock className="w-3.5 h-3.5 text-[#2f7572]" strokeWidth={2.2} />
                            <span>Locked</span>
                          </span>
                        </div>

                        {isFreelancerView && (
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="text-xs text-slate-500">
                              {activeReq.zipFileName
                                ? `Attached file: ${activeReq.zipFileName}`
                                : 'Default project archive will be packaged automatically unless you upload a custom ZIP.'}
                            </span>
                            <label className="px-4 py-2 rounded-full border border-[#cfe2df] bg-white hover:border-[#2f7572] text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5 cursor-pointer transition-colors">
                              <FileArchive className="w-3.5 h-3.5 text-[#2f7572]" />
                              <span>
                                {activeReq.zipFileName ? 'Replace ZIP' : 'Attach Custom ZIP'}
                              </span>
                              <input
                                type="file"
                                accept=".zip,application/zip"
                                onChange={handleUploadZip}
                                className="sr-only"
                              />
                            </label>
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="rounded-xl border border-[#cde4e1] bg-[#ebf6f5]/70 p-4 space-y-3.5">
                        {/* Download ZIP Row */}
                        <div className="flex flex-wrap items-center justify-between gap-4">
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="w-10 h-10 rounded-xl bg-white border border-[#cde4e1] text-[#2f7572] flex items-center justify-center shrink-0">
                              <FileArchive className="w-5 h-5" />
                            </div>
                            <div className="min-w-0">
                              <p className="text-sm font-bold text-slate-900 truncate">
                                {activeReq.zipFileName ||
                                  `${activeReq.projectTitle
                                    .toLowerCase()
                                    .replace(/[^a-z0-9]+/g, '-')
                                    .replace(/^-|-$/g, '') || 'fyvora-project'}.zip`}
                              </p>
                              <p className="text-xs text-slate-600 mt-0.5">
                                {activeReq.zipDownloaded
                                  ? 'Downloaded & saved to My Projects'
                                  : 'Complete project archive · Verified final delivery'}
                              </p>
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-2 shrink-0">
                            {isFreelancerView && (
                              <label className="px-3.5 py-2 rounded-full border border-[#cfe2df] bg-white hover:border-[#2f7572] text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5 cursor-pointer transition-colors">
                                <FileArchive className="w-3.5 h-3.5 text-[#2f7572]" />
                                <span>Replace ZIP</span>
                                <input
                                  type="file"
                                  accept=".zip,application/zip"
                                  onChange={handleUploadZip}
                                  className="sr-only"
                                />
                              </label>
                            )}

                            <button
                              type="button"
                              onClick={() => {
                                triggerProjectZipDownload(activeReq);
                                if (!isFreelancerView) {
                                  onProjectZipDownloaded?.(activeReq);
                                  showToast(
                                    'Downloading your project ZIP — saved to My Projects'
                                  );
                                } else {
                                  showToast('Downloading your project ZIP archive');
                                }
                              }}
                              className="px-5 py-2.5 rounded-full bg-[#2f7572] hover:bg-[#245e5b] text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-2 shadow-sm transition-colors cursor-pointer shrink-0"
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
                            <div className="pt-3.5 border-t border-[#d6e8e5] flex flex-wrap items-center justify-between gap-3">
                              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
                                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-white border border-[#cde4e1] font-semibold text-[#2f7572] tabular-nums">
                                  <Star className="w-3.5 h-3.5 fill-[#2f7572] text-[#2f7572]" />
                                  <span>{avgRating} Avg Rating</span>
                                </span>
                                <span>
                                  {savedRating
                                    ? `You rated ${activeReq.freelancerName} ${savedRating}/5`
                                    : `Rate ${activeReq.freelancerName} (starts at 5.0 average)`}
                                </span>
                              </div>

                              {savedRating ? (
                                <span className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md border border-[#cfe2df] bg-white text-xs font-semibold text-[#2f7572] tabular-nums shrink-0">
                                  <Star className="w-3.5 h-3.5 fill-[#2f7572] text-[#2f7572]" />
                                  <span>Rated {savedRating}/5</span>
                                </span>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => setRatingModalOpen(true)}
                                  className="px-4 py-2 rounded-md border border-[#cadad7] hover:border-[#2f7572] bg-white hover:bg-[#f4fbfa] text-slate-800 hover:text-[#2f7572] text-xs sm:text-sm font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
                                >
                                  <Star className="w-3.5 h-3.5 text-[#2f7572]" />
                                  <span>Rate This Freelancer</span>
                                </button>
                              )}
                            </div>
                          );
                        })()}

                        {/* Delete Chat Option — Shown After User Successfully Downloads ZIP */}
                        {!isFreelancerView && activeReq.zipDownloaded && (
                          <div className="pt-3.5 border-t border-[#d6e8e5]">
                            {confirmDeleteChatId === activeReq.id ? (
                              <div className="rounded-lg border border-rose-200 bg-white p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                                <p className="text-xs text-slate-600 leading-relaxed">
                                  Your project ZIP stays saved inside{' '}
                                  <span className="font-semibold text-slate-800">
                                    My Projects
                                  </span>
                                  . Deleting this chat will clear the thread and its rating option from chat.
                                </p>
                                <div className="flex items-center gap-2 shrink-0">
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteChatId(null)}
                                    className="px-3 py-1.5 rounded-md border border-[#d5e3e1] bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 transition-colors cursor-pointer"
                                  >
                                    Cancel
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setConfirmDeleteChatId(null);
                                      onDeleteStudentChat?.(activeReq.id);
                                    }}
                                    className="px-3.5 py-1.5 rounded-md bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                    <span>Confirm Delete</span>
                                  </button>
                                </div>
                              </div>
                            ) : (
                              <div className="flex flex-wrap items-center justify-between gap-2.5">
                                <p className="text-xs text-slate-600">
                                  ZIP downloaded — your deliverable is now saved in{' '}
                                  <span className="font-semibold text-[#2f7572]">
                                    My Projects
                                  </span>
                                  .
                                </p>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteChatId(activeReq.id)}
                                  className="px-3.5 py-2 rounded-md border border-rose-200 bg-white hover:bg-rose-50 text-rose-700 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                  <span>Delete Chat with Freelancer</span>
                                </button>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    )}
                  </TimelineMilestone>
                </div>
              </div>
            </section>
          </div>
        )}
      </div>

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
