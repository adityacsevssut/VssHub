'use client';

import React from 'react';
import { Star, Users } from 'lucide-react';
import BackButton from '@/components/common/BackButton';
import ProtectedImage from '@/components/common/ProtectedImage';
import SectionHeading from '@/components/common/SectionHeading';

const PLATFORM_HIGHLIGHTS = [
  {
    num: '01',
    title: 'Digital Store',
    note: 'GD editable templates, PPT decks, portfolios & DSA PDFs.',
  },
  {
    num: '02',
    title: 'Campus Talent',
    note: 'Designers, developers, video editors & AI model engineers.',
  },
  {
    num: '03',
    title: 'Role Clarity',
    note: 'Student hiring requests & separate Client Chat workspace.',
  },
  {
    num: '04',
    title: 'Protected Checkout',
    note: 'Phase tracking, FYVORA10 discount & Razorpay-verified ZIPs.',
  },
];

const STORE_FLOW = [
  { num: '01', title: 'Browse Categories', note: 'Explore GD Templates, PPTs, Portfolios & DSA PDFs.' },
  { num: '02', title: 'Filter & Preview', note: 'Filter by topic, free kits, or price and check previews.' },
  { num: '03', title: 'Save Student Info', note: 'Add College, Branch & Year once in Account.' },
  { num: '04', title: 'Simple Checkout', note: 'Apply code FYVORA10 in bag and checkout.' },
];

const FREELANCER_FLOW = [
  { num: '01', title: 'Send Request', note: 'Students message creators in Custom Templates (freelancers blocked).' },
  { num: '02', title: 'Set Cost & Phases', note: 'Freelancer accepts, sets Cost, Phases (1–5) & optional Advance.' },
  { num: '03', title: 'Direct Chat', note: 'Telegram & LinkedIn links unlock inside the timeline.' },
  { num: '04', title: 'Verify & Download ZIP', note: 'After Final Checkout (Razorpay verified), download ZIP.' },
];

export default function AboutFyvoraView({
  goBackHome,
  backLabel = 'Back to Home',
  stats = { activeUsers: null, avgRating: null, feedbackCount: 0 },
  statsLoading = false,
  onRefreshStats,
}) {
  const avgRatingLabel = statsLoading
    ? 'Loading...'
    : stats?.avgRating !== null && stats?.avgRating !== undefined
      ? `${Number(stats.avgRating).toFixed(1)} / 5`
      : 'No ratings yet';
  const activeUsersLabel = statsLoading
    ? 'Loading...'
    : Number(stats?.activeUsers ?? 0).toLocaleString('en-IN');

  return (
    <main className="flex-1 bg-white pb-14">
      {/* Compact Classic Header */}
      <section className="bg-[#ebf6f5]/85 border-b border-[#dceae8]">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-9">
          <BackButton
            onClick={goBackHome}
            label={backLabel}
            className="mb-5"
          />

          <div className="flex flex-col-reverse md:flex-row md:items-center justify-between gap-6">
            <div className="text-center md:text-left space-y-4">
              <h1 className="text-2xl sm:text-3xl font-bold uppercase tracking-wider text-[#2f7572]">
                About Fyvora
              </h1>

              {/* Classic Dynamic Backend Stat Buttons */}
              <div className="flex flex-wrap items-center justify-center md:justify-start gap-3">
                <button
                  type="button"
                  onClick={() => onRefreshStats?.()}
                  title="Live average Fyvora rating from student feedback"
                  className="inline-flex items-center gap-2.5 px-4 py-2.5 rounded-lg border border-[#cde4e1] hover:border-[#2f7572] bg-white text-left transition-colors cursor-pointer shadow-[0_1px_2px_rgba(15,23,42,0.04)]"
                >
                  <span className="w-8 h-8 rounded-md bg-[#ebf6f5] text-[#2f7572] inline-flex items-center justify-center shrink-0">
                    <Star className="w-4 h-4 fill-[#2f7572] text-[#2f7572]" />
                  </span>
                  <span className="leading-tight">
                    <span className="block text-[11px] font-medium uppercase tracking-wider text-slate-500">
                      Avg Rating
                    </span>
                    <span className="block text-sm font-bold text-slate-900 tabular-nums mt-0.5">
                      {avgRatingLabel}
                      {!statsLoading && stats?.feedbackCount > 0 && (
                        <span className="ml-1.5 text-[11px] font-normal text-slate-500">
                          ({stats.feedbackCount})
                        </span>
                      )}
                    </span>
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => onRefreshStats?.()}
                  title="Total unique users who have logged in to Fyvora"
                  className="inline-flex items-center gap-2.5 px-4 py-2.5 rounded-lg border border-[#cde4e1] hover:border-[#2f7572] bg-white text-left transition-colors cursor-pointer shadow-[0_1px_2px_rgba(15,23,42,0.04)]"
                >
                  <span className="w-8 h-8 rounded-md bg-[#ebf6f5] text-[#2f7572] inline-flex items-center justify-center shrink-0">
                    <Users className="w-4 h-4" />
                  </span>
                  <span className="leading-tight">
                    <span className="block text-[11px] font-medium uppercase tracking-wider text-slate-500">
                      Active Users
                    </span>
                    <span className="block text-sm font-bold text-slate-900 tabular-nums mt-0.5">
                      {activeUsersLabel}
                    </span>
                  </span>
                </button>
              </div>
            </div>

            <div
              onContextMenu={(e) => e.preventDefault()}
              className="w-44 sm:w-56 shrink-0 self-center mx-auto md:mx-0 protected-media"
            >
              <ProtectedImage
                src="/images/brand/fyvora-logo-transparent.png"
                alt="FYVORA Logo"
                className="w-full h-auto object-contain select-none"
              />
            </div>
          </div>
        </div>
      </section>

      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pt-9 space-y-9">
        {/* 1. What Fyvora Brings Together */}
        <section>
          <SectionHeading className="mb-3.5">
            What Fyvora Brings Together
          </SectionHeading>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            {PLATFORM_HIGHLIGHTS.map((item) => (
              <div
                key={item.num}
                className="rounded-xl border border-[#e5eeee] bg-white hover:border-[#5cbdb9] p-4 sm:p-5 transition-colors"
              >
                <span className="text-xs font-bold text-[#5cbdb9] tabular-nums">
                  {item.num}
                </span>
                <h3 className="text-sm font-bold text-slate-900 mt-1.5">
                  {item.title}
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed mt-1">
                  {item.note}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* 2. How Fyvora Store Works */}
        <section>
          <SectionHeading className="mb-3.5">
            How Fyvora Store Works
          </SectionHeading>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            {STORE_FLOW.map((step) => (
              <div
                key={step.num}
                className="rounded-xl border border-[#e5eeee] bg-white hover:border-[#5cbdb9] p-4 sm:p-5 transition-colors"
              >
                <span className="text-xs font-bold text-[#5cbdb9] tabular-nums">
                  {step.num}
                </span>
                <h3 className="text-sm font-bold text-slate-900 mt-1.5">
                  {step.title}
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed mt-1">
                  {step.note}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* 3. How Freelancer Services Work */}
        <section>
          <SectionHeading className="mb-3.5">
            How Freelancers Work
          </SectionHeading>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            {FREELANCER_FLOW.map((step) => (
              <div
                key={step.num}
                className="rounded-xl border border-[#e5eeee] bg-white hover:border-[#5cbdb9] p-4 sm:p-5 transition-colors"
              >
                <span className="text-xs font-bold text-[#5cbdb9] tabular-nums">
                  {step.num}
                </span>
                <h3 className="text-sm font-bold text-slate-900 mt-1.5">
                  {step.title}
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed mt-1">
                  {step.note}
                </p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}
