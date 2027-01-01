'use client';

import React, { useState } from 'react';
import {
  Ban,
  CalendarClock,
  CheckCircle2,
  Download,
  FileArchive,
  FolderKanban,
  Hash,
  Star,
} from 'lucide-react';
import BackButton from '@/components/common/BackButton';
import EmptyPageNotice from '@/components/common/EmptyPageNotice';
import RateFreelancerModal from '@/components/modals/RateFreelancerModal';
import { formatBytes } from '@/utils/zipCompressor';

function formatDeliveredDateTime(project) {
  const raw = project?.deliveredAt || project?.downloadedAt;
  if (raw) {
    const d = new Date(raw);
    if (!Number.isNaN(d.getTime())) {
      const datePart = d.toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      });
      const timePart = d.toLocaleTimeString('en-IN', {
        hour: 'numeric',
        minute: '2-digit',
      });
      return `${datePart} · ${timePart}`;
    }
  }
  return project?.createdAt || '—';
}

function getUniqueProjectCode(project) {
  if (project?.projectCode) return String(project.projectCode).toUpperCase();
  if (project?.uniqueId) return String(project.uniqueId).toUpperCase();
  const raw = String(project?.id || '000000')
    .replace(/[^a-zA-Z0-9]/g, '')
    .toUpperCase();
  const code = (raw.slice(-6) || '000000').padStart(6, '0');
  return `FYV-PRJ-${code}`;
}

export default function MyProjectsView({
  isFreelancerView = false,
  myProjects = [],
  myRatingsByProject = {},
  myRatingsByFreelancer = {},
  onSubmitFreelancerRating,
  onDownloadProjectZip,
  onTerminateChat,
  backLabel = 'Back to Home',
  goBack,
  goHome,
  showToast,
}) {
  const [ratingTarget, setRatingTarget] = useState(null);
  const [ratingBusy, setRatingBusy] = useState(false);
  const [confirmTerminateId, setConfirmTerminateId] = useState(null);
  const [terminatingId, setTerminatingId] = useState(null);
  const displayedProjects = Array.isArray(myProjects) ? myProjects : [];

  const countLabel = isFreelancerView
    ? `${displayedProjects.length} ${displayedProjects.length === 1 ? 'Delivered Project' : 'Delivered Projects'}`
    : `${displayedProjects.length} ${displayedProjects.length === 1 ? 'Received Project' : 'Received Projects'}`;

  return (
    <main className="flex-1 bg-[#f5f6f6] pb-16">
      {/* Classic Page Header */}
      <div className="bg-white border-b border-slate-200">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
          <BackButton
            onClick={goBack}
            label={backLabel}
            variant="box"
            className="mb-4"
          />

          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#1f4f4d]">
                {isFreelancerView ? 'Delivered Work' : 'Freelancer Deliverables'}
              </p>
              <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight mt-0.5">
                My Projects
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 mt-1">
                {isFreelancerView
                  ? 'Completed projects delivered to clients.'
                  : 'Completed projects received from campus freelancers, with ZIP download and rating.'}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="h-9 inline-flex items-center gap-2 px-3 rounded-md bg-slate-50 border border-slate-200 text-xs font-medium text-slate-700 tabular-nums">
                <FolderKanban className="w-3.5 h-3.5 text-[#1f4f4d]" />
                <span>{countLabel}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        {displayedProjects.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-md p-6 sm:p-10 text-center space-y-5">
            <EmptyPageNotice
              image="/images/banners/why-fyvora-banner.jpg"
              imageAlt="My Projects Deliverables"
              text={
                isFreelancerView
                  ? 'No delivered projects yet. Completed client projects will appear here.'
                  : 'No projects received from freelancers yet. Once a project is completed, it will appear here with download and rating options.'
              }
              compact
            />
            {!isFreelancerView && (
              <div>
                <button
                  type="button"
                  onClick={() => goHome('custom-template-section')}
                  className="h-10 px-5 rounded-md bg-[#1f4f4d] hover:bg-[#173d3b] border border-[#183d3b] text-white text-sm font-medium transition-colors cursor-pointer"
                >
                  Explore Custom Services
                </button>
              </div>
            )}
          </div>
        ) : isFreelancerView ? (
          /* FREELANCER VIEW: Client Profile, "Project delivered to <name>", Project Name, Delivered Time & Unique Project ID */
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
            {displayedProjects.map((project) => {
              const clientName = project.studentName || 'Student';
              const clientAvatar = project.studentAvatar || '';
              const clientInitial = (clientName.trim()[0] || 'S').toUpperCase();
              const deliveredTime = formatDeliveredDateTime(project);
              const projectCode = getUniqueProjectCode(project);

              return (
                <article
                  key={project.id}
                  className="bg-white border border-slate-200 hover:border-[#1f4f4d]/45 rounded-md overflow-hidden flex flex-col justify-between shadow-[0_1px_2px_rgba(15,23,42,0.04)] hover:shadow-[0_10px_24px_-16px_rgba(31,79,77,0.25)] transition-all"
                >
                  <span
                    aria-hidden="true"
                    className="h-[3px] w-full bg-emerald-500 block"
                  />

                  <div className="p-5 space-y-4">
                    {/* User Profile + Delivered To */}
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="relative w-10 h-10 shrink-0">
                        {clientAvatar ? (
                          <img
                            src={clientAvatar}
                            alt={clientName}
                            className="w-10 h-10 rounded-full object-cover object-top border border-slate-200 bg-slate-100"
                          />
                        ) : (
                          <div className="w-10 h-10 rounded-full bg-[#1f4f4d] border border-[#183d3b] text-white font-semibold text-sm flex items-center justify-center">
                            {clientInitial}
                          </div>
                        )}
                        <span
                          title="Delivered"
                          className="absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-full bg-emerald-500 text-white ring-2 ring-white flex items-center justify-center"
                        >
                          <CheckCircle2 className="w-2.5 h-2.5" strokeWidth={2.6} />
                        </span>
                      </div>

                      <div className="min-w-0">
                        <p className="text-[11px] font-medium text-slate-500 leading-tight">
                          Project delivered to
                        </p>
                        <p className="text-sm font-bold text-slate-900 truncate mt-0.5">
                          {clientName}
                        </p>
                      </div>
                    </div>

                    {/* Project Name */}
                    <div className="pt-3 border-t border-slate-100">
                      <p className="text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-400">
                        Project Name
                      </p>
                      <h2 className="text-[15px] font-bold text-slate-900 tracking-tight leading-snug mt-1">
                        {project.projectTitle || 'Custom Project'}
                      </h2>
                    </div>
                  </div>

                  {/* Footer Metadata: Delivered Time & Unique Project ID */}
                  <div className="px-5 py-3 bg-slate-50/80 border-t border-slate-200 space-y-2 text-[11px]">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-slate-500 font-medium shrink-0">
                        <CalendarClock className="w-3.5 h-3.5 text-[#1f4f4d]" />
                        <span>Delivered</span>
                      </span>
                      <span className="font-semibold text-slate-800 tabular-nums text-right truncate">
                        {deliveredTime}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-slate-500 font-medium shrink-0">
                        <Hash className="w-3.5 h-3.5 text-[#1f4f4d]" />
                        <span>Project ID</span>
                      </span>
                      <span className="font-mono text-[10.5px] font-semibold text-[#1f4f4d] bg-white border border-slate-200 rounded px-2 py-0.5 tracking-wide shrink-0">
                        {projectCode}
                      </span>
                    </div>

                    {onTerminateChat && (
                      <div className="pt-2 border-t border-slate-200/80">
                        {project.chatTerminated ? (
                          <div className="h-8 px-2.5 rounded-md border border-rose-200 bg-rose-50 text-rose-700 text-[11px] font-semibold flex items-center justify-center gap-1.5">
                            <Ban className="w-3.5 h-3.5" />
                            <span>Chat Terminated</span>
                          </div>
                        ) : confirmTerminateId === project.id ? (
                          <div className="flex items-center justify-between gap-1.5">
                            <button
                              type="button"
                              onClick={() => setConfirmTerminateId(null)}
                              className="flex-1 h-8 rounded-md border border-slate-300 bg-white text-[11px] font-medium text-slate-700 cursor-pointer"
                            >
                              Cancel
                            </button>
                            <button
                              type="button"
                              disabled={terminatingId === project.id}
                              onClick={async () => {
                                setTerminatingId(project.id);
                                try {
                                  const ok = await onTerminateChat(project.id);
                                  if (ok) setConfirmTerminateId(null);
                                } finally {
                                  setTerminatingId(null);
                                }
                              }}
                              className="flex-1 h-8 rounded-md bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-semibold cursor-pointer disabled:opacity-60"
                            >
                              {terminatingId === project.id ? 'Closing...' : 'Confirm'}
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmTerminateId(project.id)}
                            className="w-full h-8 rounded-md border border-rose-300 bg-white hover:bg-rose-50 text-rose-700 text-[11px] font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                          >
                            <Ban className="w-3.5 h-3.5" />
                            <span>Terminate Chat</span>
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          /* USER VIEW: "Project received by <name>" + rating option + ZIP download */
          <div className="space-y-4">
            {displayedProjects.map((project) => {
              const displayZipName =
                project.zipFileName ||
                `${String(project.projectTitle || 'fyvora-project')
                  .toLowerCase()
                  .replace(/[^a-z0-9]+/g, '-')
                  .replace(/^-|-$/g, '') || 'fyvora-project'}.zip`;
              const savedDate = project.downloadedAt || project.deliveredAt;
              const formattedDate = savedDate
                ? new Date(savedDate).toLocaleDateString('en-IN', {
                    day: '2-digit',
                    month: 'short',
                    year: 'numeric',
                  })
                : project.createdAt || '';
              const paidLabel =
                project.finalPaidTotal ?? project.totalPrice ?? null;
              const savedRating =
                myRatingsByFreelancer?.[project.freelancerId]?.rating ??
                myRatingsByProject?.[project.id]?.rating ??
                project.ratingGiven ??
                project.ratedByStudent ??
                null;

              return (
                <article
                  key={project.id}
                  className="bg-white border border-slate-200 hover:border-[#1f4f4d]/50 rounded-md p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)] transition-colors"
                >
                  <div className="flex items-start sm:items-center gap-4 min-w-0">
                    <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-md border border-slate-200 bg-[#f4f8f7] text-[#1f4f4d] flex items-center justify-center shrink-0">
                      <FileArchive className="w-6 h-6" strokeWidth={1.7} />
                    </div>

                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded border border-emerald-200 bg-emerald-50 text-[10px] font-semibold uppercase tracking-[0.05em] text-emerald-800">
                          <CheckCircle2 className="w-3 h-3" />
                          <span>Received</span>
                        </span>
                        {project.freelancerDomain && (
                          <span className="text-[11px] font-medium text-slate-500">
                            {project.freelancerDomain}
                          </span>
                        )}
                        {savedRating ? (
                          <span
                            className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded border border-[#cde4e1] bg-[#ebf6f5]"
                            aria-label={`Rated ${savedRating} out of 5`}
                          >
                            {[1, 2, 3, 4, 5].map((n) => (
                              <Star
                                key={n}
                                className={`w-3 h-3 ${
                                  n <= savedRating
                                    ? 'fill-[#1f4f4d] text-[#1f4f4d]'
                                    : 'text-slate-300'
                                }`}
                              />
                            ))}
                          </span>
                        ) : null}
                      </div>

                      <h2 className="text-sm sm:text-base font-bold text-slate-900 tracking-tight line-clamp-2">
                        {project.projectTitle}
                      </h2>

                      <p className="text-xs text-slate-600">
                        Project received by{' '}
                        <span className="font-semibold text-slate-900">
                          {project.freelancerName || 'Campus Freelancer'}
                        </span>
                        {paidLabel !== null ? ` · ₹${Number(paidLabel).toFixed(0)}` : ''}
                      </p>

                      <div className="flex items-center gap-2 text-xs text-slate-500">
                        <FileArchive className="w-3.5 h-3.5 text-[#1f4f4d] shrink-0" />
                        <span className="truncate">
                          {project.hasUploadedZip ? displayZipName : 'ZIP pending upload'}
                          {project.zipSizeBytes ? ` · ${formatBytes(project.zipSizeBytes)}` : ''}
                          {formattedDate ? ` · Saved ${formattedDate}` : ''}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap sm:flex-nowrap items-center gap-2.5 shrink-0 pt-3 sm:pt-0 border-t sm:border-t-0 border-slate-100">
                    {onTerminateChat &&
                      (project.chatTerminated ? (
                        <span className="h-9 px-3 rounded-md border border-rose-200 bg-rose-50 text-rose-700 text-xs font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap">
                          <Ban className="w-3.5 h-3.5" />
                          <span>Chat Terminated</span>
                        </span>
                      ) : confirmTerminateId === project.id ? (
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setConfirmTerminateId(null)}
                            className="h-9 px-2.5 rounded-md border border-slate-300 bg-white text-xs font-medium text-slate-700 cursor-pointer"
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            disabled={terminatingId === project.id}
                            onClick={async () => {
                              setTerminatingId(project.id);
                              try {
                                const ok = await onTerminateChat(project.id);
                                if (ok) setConfirmTerminateId(null);
                              } finally {
                                setTerminatingId(null);
                              }
                            }}
                            className="h-9 px-3 rounded-md bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
                          >
                            {terminatingId === project.id ? 'Closing...' : 'Confirm'}
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmTerminateId(project.id)}
                          className="h-9 px-3 rounded-md border border-rose-300 bg-white hover:bg-rose-50 text-rose-700 text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                        >
                          <Ban className="w-3.5 h-3.5" />
                          <span>Terminate Chat</span>
                        </button>
                      ))}

                    {!savedRating && onSubmitFreelancerRating && (
                      <button
                        type="button"
                        onClick={() => setRatingTarget(project)}
                        className="h-9 px-3.5 rounded-md border border-slate-300 hover:border-[#1f4f4d] bg-white hover:bg-slate-50 text-slate-800 hover:text-[#1f4f4d] text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <Star className="w-3.5 h-3.5 text-[#1f4f4d]" />
                        <span>Rate Freelancer</span>
                      </button>
                    )}

                    <button
                      type="button"
                      disabled={!project.hasUploadedZip}
                      onClick={() => {
                        if (onDownloadProjectZip) {
                          onDownloadProjectZip(project);
                          return;
                        }
                        showToast?.('ZIP file is not uploaded yet.');
                      }}
                      className="flex-1 sm:flex-initial h-9 px-4 rounded-md bg-[#1f4f4d] hover:bg-[#173d3b] border border-[#183d3b] disabled:opacity-45 text-white text-xs font-medium inline-flex items-center justify-center gap-1.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.12),0_1px_2px_rgba(15,23,42,0.16)] transition-colors cursor-pointer disabled:cursor-not-allowed whitespace-nowrap"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>{project.hasUploadedZip ? 'Download ZIP' : 'ZIP Pending'}</span>
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* Rating Modal — strictly user side only */}
      {!isFreelancerView && (
        <RateFreelancerModal
          isOpen={Boolean(ratingTarget)}
          freelancerName={ratingTarget?.freelancerName}
          projectTitle={ratingTarget?.projectTitle}
          isBusy={ratingBusy}
          onClose={() => setRatingTarget(null)}
          onSubmit={async ({ rating, reviewText }) => {
            if (!ratingTarget || !onSubmitFreelancerRating) return;
            setRatingBusy(true);
            try {
              const result = await onSubmitFreelancerRating({
                freelancerId: ratingTarget.freelancerId,
                projectRef: ratingTarget.id,
                rating,
                reviewText,
              });
              if (result?.ok) {
                setRatingTarget(null);
              }
            } finally {
              setRatingBusy(false);
            }
          }}
        />
      )}
    </main>
  );
}
