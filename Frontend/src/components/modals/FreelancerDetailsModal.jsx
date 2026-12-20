'use client';

import React from 'react';
import { ExternalLink, X } from 'lucide-react';
import { normalizePortfolioUrl, parseHostelInfo } from '@/utils/freelancer';

export default function FreelancerDetailsModal({
  detailFreelancer,
  detailRank,
  totalFreelancers,
  onClose,
}) {
  if (!detailFreelancer) return null;

  const detailHostel = parseHostelInfo(detailFreelancer.hostel);
  const lowestCostDigits = String(
    detailFreelancer.lowestProjectCost ?? detailFreelancer.price ?? '99'
  ).replace(/\D/g, '');
  const detailLowestCost = `₹${lowestCostDigits || '99'}`;
  const detailSpecialist =
    detailFreelancer.specialistIn ||
    (detailFreelancer.skills || []).slice(0, 2).join(', ') ||
    detailFreelancer.role;
  const detailDomain = detailFreelancer.domain || detailFreelancer.role;
  const detailPortfolioUrl = normalizePortfolioUrl(
    detailFreelancer.portfolioUrl
  );

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${detailFreelancer.name} details`}
      className="fixed inset-0 z-[60] flex items-center justify-center p-4"
    >
      <div onClick={onClose} className="fixed inset-0 bg-slate-900/35" />
      <div className="relative bg-white rounded-xl border border-[#dceae8] max-w-md w-full max-h-[90vh] overflow-y-auto thin-scrollbar shadow-lg z-10 p-6 sm:p-7">
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
          aria-label="Close freelancer details"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="flex items-center gap-4 pr-7">
          {detailFreelancer.avatar ? (
            <img
              src={detailFreelancer.avatar}
              alt={detailFreelancer.name}
              className="w-14 h-14 rounded-full object-cover object-top border border-[#e5eeee] shrink-0"
            />
          ) : (
            <div className="w-14 h-14 rounded-full bg-[#ebf6f5] border border-[#dceae8] text-[#2f7572] font-bold text-lg flex items-center justify-center shrink-0">
              {(detailFreelancer.name?.trim()?.[0] || 'F').toUpperCase()}
            </div>
          )}
          <div className="min-w-0">
            <h3 className="text-lg font-bold text-slate-900 truncate">
              {detailFreelancer.name}
            </h3>
            <p className="text-sm font-medium text-[#2f7572] mt-0.5">
              {detailFreelancer.role}
            </p>
            <p className="text-xs text-slate-500 mt-0.5">
              {detailFreelancer.branch} • {detailFreelancer.status}
            </p>
          </div>
        </div>

        <div className="my-5 border-t border-[#eef5f4] pt-4 space-y-2.5 text-xs sm:text-sm">
          <div className="flex items-baseline justify-between gap-4">
            <span className="text-slate-500">Rank</span>
            <span className="text-[#2f7572] font-semibold text-right">
              {detailRank} / {totalFreelancers} Freelancers
            </span>
          </div>
          <div className="flex items-baseline justify-between gap-4">
            <span className="text-slate-500">College</span>
            <span className="text-slate-900 font-medium text-right">
              {detailFreelancer.college || detailHostel?.hall}
            </span>
          </div>
          {detailHostel?.responseTime && (
            <div className="flex items-baseline justify-between gap-4">
              <span className="text-slate-500">Response time</span>
              <span className="text-slate-900 font-medium text-right">
                {detailHostel.responseTime}
              </span>
            </div>
          )}
          <div className="flex items-baseline justify-between gap-4">
            <span className="text-slate-500">Completed</span>
            <span className="text-slate-900 font-medium text-right">
              {detailFreelancer.projects} projects · ★{' '}
              {Number(detailFreelancer.rating).toFixed(1)}
            </span>
          </div>
          <div className="flex items-baseline justify-between gap-4">
            <span className="text-slate-500">
              Minimum Price For Project Completion (Starting From)
            </span>
            <span className="text-slate-900 font-semibold text-right shrink-0">
              {detailLowestCost}
            </span>
          </div>
          <div className="flex items-baseline justify-between gap-4">
            <span className="text-slate-500 shrink-0">Specialist in</span>
            <span className="text-slate-900 font-medium text-right">
              {detailSpecialist}
            </span>
          </div>
          {detailPortfolioUrl && (
            <div className="flex items-center justify-between gap-4">
              <span className="text-slate-500 shrink-0">Portfolio & Works</span>
              <a
                href={detailPortfolioUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="h-7 px-3 rounded-full border border-[#cde4e1] hover:border-[#2f7572] bg-[#fafdfd] text-xs font-semibold text-[#2f7572] inline-flex items-center gap-1.5 transition-colors shrink-0"
              >
                <span>My Profile</span>
                <ExternalLink className="w-3 h-3 shrink-0" />
              </a>
            </div>
          )}
        </div>

        <div className="border-t border-[#eef5f4] pt-4">
          <p className="text-sm text-slate-600 leading-relaxed">
            {detailFreelancer.bio}
          </p>

          <div className="mt-4 flex flex-wrap gap-1.5">
            {(detailFreelancer.skills || []).map((skill) => (
              <span
                key={skill}
                className="px-2.5 py-1 rounded-md border border-[#e5eeee] bg-[#fafdfd] text-xs font-medium text-slate-700"
              >
                {skill}
              </span>
            ))}
          </div>
        </div>

        {(detailFreelancer.achievements || []).length > 0 && (
          <div className="mt-4 pt-4 border-t border-[#eef5f4]">
            <p className="text-xs font-semibold text-slate-500 mb-2">
              Achievements
            </p>
            <ul className="space-y-1.5">
              {detailFreelancer.achievements.slice(0, 5).map((item) => (
                <li
                  key={item}
                  className="flex items-start gap-2 text-xs sm:text-[13px] text-slate-700 leading-snug"
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-[#5cbdb9] mt-1.5 shrink-0" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="mt-6 pt-4 border-t border-[#eef5f4]">
          <div className="w-full py-2.5 px-4 rounded-full border border-[#dceae8] bg-[#f8fbfb] text-xs sm:text-sm font-semibold text-[#2f7572] text-center">
            {detailDomain}
          </div>
        </div>
      </div>
    </div>
  );
}
