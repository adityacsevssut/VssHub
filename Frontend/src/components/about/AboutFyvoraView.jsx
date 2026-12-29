'use client';

import React from 'react';
import { Star, Users } from 'lucide-react';
import BackButton from '@/components/common/BackButton';
import ProtectedImage from '@/components/common/ProtectedImage';
import SectionHeading from '@/components/common/SectionHeading';

const PLATFORM_HIGHLIGHTS = [
  {
    num: '01',
    eyebrow: '01 · Storefront',
    title: 'Digital Store',
    note: 'GD editable templates, PPT decks, portfolios & DSA PDFs.',
    image: '/images/about/about-h1-store.webp',
    imageAlt: 'Isometric collection of editable design templates, presentation slides, web portfolio, and study PDFs',
  },
  {
    num: '02',
    eyebrow: '02 · Creators',
    title: 'Campus Talent',
    note: 'Designers, developers, video editors & AI model engineers.',
    image: '/images/about/about-h2-talent.webp',
    imageAlt: 'Connected emblems for graphic designers, developers, video editors, and AI model engineers',
  },
  {
    num: '03',
    eyebrow: '03 · Workspaces',
    title: 'Role Clarity',
    note: 'Student hiring requests & separate Client Chat workspace.',
    image: '/images/about/about-h3-roles.webp',
    imageAlt: 'Student request panel sending a paper plane into a separate client checklist and chat workspace',
  },
  {
    num: '04',
    eyebrow: '04 · Protection',
    title: 'Protected Checkout',
    note: 'Phase tracking & Razorpay-verified ZIPs.',
    image: null,
    imageAlt: '',
  },
];

const STORE_FLOW = [
  {
    num: '01',
    eyebrow: '01 · Explore',
    title: 'Browse Categories',
    note: 'Explore GD Templates, PPTs, Portfolios & DSA PDFs.',
    image: '/images/about/about-s1-browse.webp',
    imageAlt: 'Organized store category cards for templates, decks, portfolios, and DSA resources',
  },
  {
    num: '02',
    eyebrow: '02 · Compare',
    title: 'Filter & Preview',
    note: 'Filter by topic, free kits, or price and check previews.',
    image: '/images/about/about-s2-filter.webp',
    imageAlt: 'Filter sliders beside a document preview card with an eye icon badge',
  },
  {
    num: '03',
    eyebrow: '03 · One-Time Setup',
    title: 'Save Student Info',
    note: 'Add College, Branch & Year once in Account.',
    image: '/images/about/about-s3-profile.webp',
    imageAlt: 'Verified student ID card displaying graduation cap, avatar, and academic details',
  },
  {
    num: '04',
    eyebrow: '04 · Checkout',
    title: 'Simple Checkout',
    note: 'Review your bag and proceed to checkout.',
    image: null,
    imageAlt: '',
  },
];

const FREELANCER_FLOW = [
  {
    num: '01',
    eyebrow: '01 · Reach Out',
    title: 'Send Request',
    note: 'Users with a Student Account send requests to creators in Custom Projects.',
    image: '/images/about/about-f1-request.webp',
    imageAlt: 'Student sending a custom project request to a campus creator',
  },
  {
    num: '02',
    eyebrow: '02 · Scope & Terms',
    title: 'Set Cost & Phases',
    note: 'Freelancer accepts, sets Cost, Phases (1–5) & optional Advance.',
    image: '/images/about/about-f2-phases.webp',
    imageAlt: 'Checklist clipboard with milestone progress bars, coins, and pencil',
  },
  {
    num: '03',
    eyebrow: '03 · Collaborate',
    title: 'Direct Chat',
    note: 'Telegram & LinkedIn links unlock inside the timeline.',
    image: null,
    imageAlt: '',
  },
  {
    num: '04',
    eyebrow: '04 · Handover',
    title: 'Verify & Download ZIP',
    note: 'After Final Checkout (Razorpay verified), download ZIP.',
    image: null,
    imageAlt: '',
  },
];

function AlternatingFeatureRows({ items }) {
  return (
    <div className="space-y-10 sm:space-y-14">
      {items.map((item, idx) => {
        const imageOnLeft = idx % 2 === 1;

        if (!item.image) {
          return (
            <div
              key={item.num}
              className="rounded-2xl border border-[#e5eeee] bg-[#f7faf9]/60 px-6 py-6 sm:px-8 sm:py-7 flex items-center justify-between gap-6"
            >
              <div className="space-y-2.5 max-w-lg">
                <div className="inline-flex items-center gap-2.5">
                  <span
                    className="w-6 h-[2px] rounded-full bg-[#2f7572] shrink-0"
                    aria-hidden="true"
                  />
                  <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#2f7572]">
                    {item.eyebrow}
                  </span>
                </div>

                <h3 className="text-base sm:text-xl font-bold text-slate-900 leading-snug tracking-tight">
                  {item.title}
                </h3>

                <p className="text-[13px] sm:text-sm text-slate-600 leading-relaxed">
                  {item.note}
                </p>
              </div>

              <span
                aria-hidden="true"
                className="text-4xl sm:text-5xl font-bold tracking-tight text-[#cfe5e2] select-none tabular-nums shrink-0"
              >
                {item.num}
              </span>
            </div>
          );
        }

        return (
          <div
            key={item.num}
            className="grid grid-cols-1 md:grid-cols-12 gap-6 sm:gap-10 lg:gap-14 items-center"
          >
            {/* Text Column (Left for odd rows, Right for even rows on desktop) */}
            <div
              className={`md:col-span-6 space-y-3 ${
                imageOnLeft ? 'md:order-2 md:pl-4 lg:pl-8' : 'md:order-1 md:pr-4 lg:pr-8'
              } order-2`}
            >
              <div className="inline-flex items-center gap-2.5">
                <span
                  className="w-6 h-[2px] rounded-full bg-[#2f7572] shrink-0"
                  aria-hidden="true"
                />
                <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#2f7572]">
                  {item.eyebrow}
                </span>
              </div>

              <h3 className="text-base sm:text-xl font-bold text-slate-900 leading-snug tracking-tight">
                {item.title}
              </h3>

              <p className="text-[13px] sm:text-sm text-slate-600 leading-relaxed max-w-lg">
                {item.note}
              </p>
            </div>

            {/* Transparent Cutout Illustration Column */}
            <div
              className={`md:col-span-6 flex items-center justify-center ${
                imageOnLeft ? 'md:order-1' : 'md:order-2'
              } order-1`}
            >
              <img
                src={item.image}
                alt={item.imageAlt}
                loading="lazy"
                className="w-full max-w-[300px] sm:max-w-[360px] lg:max-w-[400px] h-auto object-contain select-none"
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}

const SHOW_PLATFORM_STATS = false;

export default function AboutFyvoraView({
  goBackHome,
  backLabel = 'Back to Home',
  stats = { activeUsers: null, avgRating: null, feedbackCount: 0 },
  statsLoading = false,
  onRefreshStats,
}) {
  const avgRatingLabel = statsLoading
    ? '—'
    : stats?.avgRating !== null && stats?.avgRating !== undefined
      ? Number(stats.avgRating).toFixed(1)
      : '—';
  const activeUsersLabel = statsLoading
    ? '—'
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

              {/* Classic Horizontal Stat Bar (hidden for now; flip SHOW_PLATFORM_STATS to true when ready) */}
              {SHOW_PLATFORM_STATS && (
              <div className="flex justify-center md:justify-start">
                <div className="inline-grid grid-cols-2 divide-x divide-[#dceae8] rounded-xl border border-[#cde4e1] bg-white shadow-[0_2px_10px_-6px_rgba(47,117,114,0.18)] overflow-hidden">
                  <button
                    type="button"
                    onClick={() => onRefreshStats?.()}
                    title="Live average Fyvora rating from student feedback"
                    className="px-6 sm:px-8 py-3 flex flex-col items-center justify-center gap-0.5 hover:bg-[#f4fbfa] transition-colors cursor-pointer"
                  >
                    <span className="text-[11px] font-medium uppercase tracking-[0.12em] text-slate-500 whitespace-nowrap">
                      Avg Rating
                    </span>
                    <span className="inline-flex items-center gap-1.5 text-lg font-bold text-slate-900 tabular-nums">
                      <Star className="w-4 h-4 fill-[#2f7572] text-[#2f7572] shrink-0" />
                      <span>{avgRatingLabel}</span>
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onRefreshStats?.()}
                    title="Total unique users who have logged in to Fyvora"
                    className="px-6 sm:px-8 py-3 flex flex-col items-center justify-center gap-0.5 hover:bg-[#f4fbfa] transition-colors cursor-pointer"
                  >
                    <span className="text-[11px] font-medium uppercase tracking-[0.12em] text-slate-500 whitespace-nowrap">
                      Users
                    </span>
                    <span className="inline-flex items-center gap-1.5 text-lg font-bold text-slate-900 tabular-nums">
                      <Users className="w-4 h-4 text-[#2f7572] shrink-0" />
                      <span>{activeUsersLabel}</span>
                    </span>
                  </button>
                </div>
              </div>
              )}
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

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 sm:pt-14 space-y-12 sm:space-y-16">
        {/* 1. What Fyvora Brings Together */}
        <section>
          <div className="mb-8 sm:mb-10">
            <SectionHeading>
              What Fyvora Brings Together
            </SectionHeading>
          </div>
          <AlternatingFeatureRows items={PLATFORM_HIGHLIGHTS} />
        </section>

        {/* 2. How Fyvora Store Works */}
        <section className="border-t border-[#edf4f3] pt-10 sm:pt-14">
          <div className="mb-8 sm:mb-10">
            <SectionHeading>
              How Fyvora Store Works
            </SectionHeading>
          </div>
          <AlternatingFeatureRows items={STORE_FLOW} />
        </section>

        {/* 3. How Freelancing Works */}
        <section className="border-t border-[#edf4f3] pt-10 sm:pt-14">
          <div className="mb-8 sm:mb-10">
            <SectionHeading>
              How Freelancing Works
            </SectionHeading>
          </div>
          <AlternatingFeatureRows items={FREELANCER_FLOW} />
        </section>
      </div>
    </main>
  );
}
