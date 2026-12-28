'use client';

import React, { useState } from 'react';
import {
  CheckCircle2,
  Download,
  FileArchive,
  FolderKanban,
  Star,
} from 'lucide-react';
import BackButton from '@/components/common/BackButton';
import EmptyPageNotice from '@/components/common/EmptyPageNotice';
import RateFreelancerModal from '@/components/modals/RateFreelancerModal';
import { triggerProjectZipDownload } from '@/utils/zipBuilder';

export default function MyProjectsView({
  isFreelancerView = false,
  myProjects = [],
  myRatingsByProject = {},
  myRatingsByFreelancer = {},
  onSubmitFreelancerRating,
  backLabel = 'Back to Home',
  goBack,
  goHome,
  showToast,
}) {
  const [ratingTarget, setRatingTarget] = useState(null);
  const [ratingBusy, setRatingBusy] = useState(false);

  const countLabel = isFreelancerView
    ? `${myProjects.length} ${myProjects.length === 1 ? 'Delivered Project' : 'Delivered Projects'}`
    : `${myProjects.length} ${myProjects.length === 1 ? 'Received Project' : 'Received Projects'}`;

  return (
    <main className="flex-1 bg-[#f7faf9] pb-16">
      {/* Page Header (matches My Product classic layout) */}
      <div className="bg-white border-b border-[#e5eeee]">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
          <BackButton onClick={goBack} label={backLabel} variant="box" className="mb-4" />

          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#5cbdb9]">
                {isFreelancerView ? 'Delivered Work' : 'Freelancer Deliverables'}
              </p>
              <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 mt-0.5">
                My Projects
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 mt-1">
                {isFreelancerView
                  ? 'Completed project archives delivered to students.'
                  : 'Projects received from campus freelancers, with direct ZIP download and rating.'}
              </p>
            </div>

            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#ebf6f5] border border-[#cde4e1] text-xs font-semibold text-[#2f7572]">
              <FolderKanban className="w-3.5 h-3.5" />
              <span>{countLabel}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        {myProjects.length === 0 ? (
          <div className="bg-white border border-[#dceae8] rounded-2xl p-6 sm:p-10 text-center space-y-5">
            <EmptyPageNotice
              image="/images/banners/why-fyvora-banner.jpg"
              imageAlt="My Projects Deliverables"
              text={
                isFreelancerView
                  ? 'No delivered projects yet. Completed student projects with verified final delivery will appear here.'
                  : 'No projects received from freelancers yet. Once you download a completed project ZIP from Freelancers (Chat), it will appear here permanently.'
              }
              compact
            />
            {!isFreelancerView && (
              <div>
                <button
                  type="button"
                  onClick={() => goHome('custom-template-section')}
                  className="px-6 py-2.5 rounded-full bg-[#fbe3e8] hover:bg-[#f6d3db] text-[#2f7572] text-sm font-semibold transition-colors cursor-pointer"
                >
                  Explore Custom Services
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            {myProjects.map((project) => {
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
              const savedRating = !isFreelancerView
                ? myRatingsByFreelancer?.[project.freelancerId]?.rating ??
                  myRatingsByProject?.[project.id]?.rating ??
                  project.ratingGiven ??
                  project.ratedByStudent ??
                  null
                : null;

              return (
                <div
                  key={project.id}
                  className="bg-white border border-[#dceae8] hover:border-[#5cbdb9] rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-[0_6px_22px_-16px_rgba(47,117,114,0.2)] transition-colors"
                >
                  <div className="flex items-start sm:items-center gap-4 min-w-0">
                    <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-xl border border-[#cde4e1] bg-[#ebf6f5] text-[#2f7572] flex items-center justify-center shrink-0">
                      <FileArchive className="w-7 h-7" strokeWidth={1.75} />
                    </div>

                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#ebf6f5] border border-[#cde4e1] text-[10px] sm:text-[11px] font-semibold text-[#2f7572]">
                          <CheckCircle2 className="w-3 h-3" />
                          <span>{isFreelancerView ? 'Delivered' : 'Received'}</span>
                        </span>
                        {project.freelancerDomain && (
                          <span className="text-[11px] font-medium text-slate-500">
                            {project.freelancerDomain}
                          </span>
                        )}
                        {!isFreelancerView && savedRating ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#fafdfd] border border-[#dceae8] text-[10px] sm:text-[11px] font-semibold text-[#2f7572] tabular-nums">
                            <Star className="w-3 h-3 fill-[#2f7572] text-[#2f7572]" />
                            <span>Rated {savedRating}/5</span>
                          </span>
                        ) : null}
                      </div>

                      <h2 className="text-sm sm:text-base font-bold text-slate-900 line-clamp-2">
                        {project.projectTitle}
                      </h2>

                      <p className="text-xs text-slate-600">
                        {isFreelancerView ? (
                          <>
                            Project delivered to{' '}
                            <span className="font-semibold text-slate-800">
                              {project.studentName || 'Student'}
                            </span>
                          </>
                        ) : (
                          <>
                            Project received from{' '}
                            <span className="font-semibold text-slate-800">
                              {project.freelancerName || 'Campus Freelancer'}
                            </span>
                          </>
                        )}
                        {paidLabel !== null ? ` · ₹${Number(paidLabel).toFixed(0)}` : ''}
                      </p>

                      <div className="flex items-center gap-2 text-xs text-slate-500">
                        <FileArchive className="w-3.5 h-3.5 text-[#2f7572] shrink-0" />
                        <span className="truncate">
                          {displayZipName}
                          {formattedDate ? ` · ${isFreelancerView ? 'Delivered' : 'Saved'} ${formattedDate}` : ''}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap sm:flex-nowrap items-center gap-2.5 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-[#eef5f4]">
                    {!isFreelancerView && !savedRating && onSubmitFreelancerRating && (
                      <button
                        type="button"
                        onClick={() => setRatingTarget(project)}
                        className="px-4 py-2 rounded-full border border-[#cadad7] hover:border-[#2f7572] bg-white hover:bg-[#f4fbfa] text-slate-800 hover:text-[#2f7572] text-xs sm:text-sm font-medium inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <Star className="w-3.5 h-3.5 text-[#2f7572]" />
                        <span>Rate Freelancer</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => {
                        triggerProjectZipDownload(project);
                        showToast?.('Downloading your project ZIP archive');
                      }}
                      className="flex-1 sm:flex-initial px-5 py-2.5 rounded-full bg-[#2f7572] hover:bg-[#245e5b] text-white text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 shadow-sm transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <Download className="w-4 h-4" />
                      <span>Download ZIP</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Rating Modal — strictly student side only */}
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
