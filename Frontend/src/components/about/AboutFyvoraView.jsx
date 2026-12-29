'use client';

import React from 'react';
import { ArrowRight, Star, Users } from 'lucide-react';
import BackButton from '@/components/common/BackButton';
import InViewStage from '@/components/common/InViewStage';
import SectionHeading from '@/components/common/SectionHeading';
import AboutIllustration from '@/components/about/AboutIllustration';

const PLATFORM_HIGHLIGHTS = [
  {
    id: 'h1',
    num: '01',
    eyebrow: '01 · Storefront',
    title: 'Digital Store',
    note: 'GD editable templates, PPT decks, portfolios & DSA PDFs.',
    points: [
      { label: 'Four Core Categories', text: 'Browse GD Templates, PPT Decks, Personal Portfolios, and DSA PDFs.' },
      { label: 'Direct Free Kits', text: 'Download free resources straight from the details page to My Product.' },
      { label: 'Clean Previews', text: 'Check top-framed thumbnails, slide previews, and resource breakdowns first.' },
    ],
    image: '/images/about/about-h1-store.webp',
    imageAlt: 'Isometric collection of editable design templates, presentation slides, web portfolio, and study PDFs',
  },
  {
    id: 'h2',
    num: '02',
    eyebrow: '02 · Creators',
    title: 'Campus Talent',
    note: 'Designers, developers, video editors & AI model engineers.',
    points: [
      { label: 'Domain-Specific Skills', text: 'Find creators listed directly under their active specialty domain.' },
      { label: 'Design Your Own AI Model', text: 'Request custom AI model workflows built by student engineers.' },
      { label: 'Real Campus Profiles', text: 'Every card shows college, role, starting rate, and live average rating.' },
    ],
    image: '/images/about/about-h2-talent.webp',
    imageAlt: 'Connected emblems for graphic designers, developers, video editors, and AI model engineers',
  },
  {
    id: 'h3',
    num: '03',
    eyebrow: '03 · Workspaces',
    title: 'Role Clarity',
    note: 'Student hiring requests & separate Client Chat workspace.',
    points: [
      { label: 'Dedicated Project Views', text: 'Track received builds in My Project and store downloads in My Product.' },
      { label: 'Clear Handover Flow', text: 'Students rate freelancers after delivery while creators see client handovers.' },
      { label: 'Account Control', text: 'Manage profile, wishlist, bag, and account deletion safely in one place.' },
    ],
    image: '/images/about/about-h3-roles.webp',
    imageAlt: 'Student request panel sending a paper plane into a separate client checklist and chat workspace',
  },
  {
    id: 'h4',
    num: '04',
    eyebrow: '04 · Protection',
    title: 'Protected Checkout',
    note: 'Phase tracking & Razorpay-verified ZIPs.',
    points: [
      { label: 'Structured Phases', text: 'Every custom project moves step by step from acceptance to delivery.' },
      { label: 'Private File Storage', text: 'Project and template ZIPs are served via short-lived signed download links.' },
      { label: 'Safe Account Guard', text: 'Accounts cannot be deleted while an active project is in progress.' },
    ],
    image: '/images/about/about-h4-checkout.webp',
    imageAlt: 'Horizontal milestone progress bar above a closed zippered folder and checkmark security shield',
  },
];

const STORE_FLOW = [
  {
    id: 's1',
    num: '01',
    eyebrow: '01 · Explore',
    title: 'Browse Categories',
    note: 'Explore GD Templates, PPTs, Portfolios & DSA PDFs.',
    points: [
      { label: 'Curated Storefront', text: 'Jump straight into any of the four student-focused resource hubs.' },
      { label: 'Clear Availability', text: 'See free badges, prices, and live item counts right on every listing page.' },
      { label: 'Quick Wishlist Save', text: 'Bookmark favorite templates in your account to revisit anytime.' },
    ],
    image: '/images/about/about-s1-browse.webp',
    imageAlt: 'Organized store category cards for templates, decks, portfolios, and DSA resources',
  },
  {
    id: 's2',
    num: '02',
    eyebrow: '02 · Compare',
    title: 'Filter & Preview',
    note: 'Filter by topic, free kits, or price and check previews.',
    points: [
      { label: 'Smart Filtering', text: 'Narrow results by template type, free-only kits, or DSA subtopics.' },
      { label: 'Detailed Previews', text: 'Inspect multi-slide galleries, tech stacks, or topic breakdowns.' },
      { label: 'Honest Ratings', text: 'Check one-time verified ratings before downloading or adding to bag.' },
    ],
    image: '/images/about/about-s2-filter.webp',
    imageAlt: 'Filter sliders beside a document preview card with an eye icon badge',
  },
  {
    id: 's3',
    num: '03',
    eyebrow: '03 · One-Time Setup',
    title: 'Save Student Info',
    note: 'Add College, Branch & Year once in Account.',
    points: [
      { label: 'Stream & Branch Lists', text: 'Choose from full BTech and MTech lists or enter your own option.' },
      { label: 'College Auto-Lookup', text: 'Search university names quickly with manual entry always available.' },
      { label: 'Synced to Backend', text: 'Your details are saved securely and ready across every Fyvora session.' },
    ],
    image: '/images/about/about-s3-profile.webp',
    imageAlt: 'Verified student ID card displaying graduation cap, avatar, and academic details',
  },
  {
    id: 's4',
    num: '04',
    eyebrow: '04 · Checkout',
    title: 'Simple Checkout',
    note: 'Review your bag and proceed to checkout.',
    points: [
      { label: 'Instant Free Access', text: 'Free items skip the bag completely and download directly to My Product.' },
      { label: 'Persistent Paid Bag', text: 'Paid items saved to your cart stay synced in your account across devices.' },
      { label: 'Order Summary Ready', text: 'Review selections cleanly before completing Razorpay checkout.' },
    ],
    image: '/images/about/about-s4-bag.webp',
    imageAlt: 'Teal shopping tote bag with blank template cards, payment card, and checkout summary card',
  },
];

const FREELANCER_FLOW = [
  {
    id: 'f1',
    num: '01',
    eyebrow: '01 · Reach Out',
    title: 'Send Request',
    note: 'Users with a Student Account send requests to creators in Custom Projects.',
    points: [
      { label: 'Dedicated Creator Pages', text: 'Review each freelancer’s full profile, services, and starting cost first.' },
      { label: 'Signed-In Requests', text: 'Authenticated student accounts submit clear project briefs in seconds.' },
      { label: 'Direct Domain Match', text: 'Connect with talent across design, web dev, video, and AI modeling.' },
    ],
    image: '/images/about/about-f1-request.webp',
    imageAlt: 'Student sending a custom project request to a campus creator',
  },
  {
    id: 'f2',
    num: '02',
    eyebrow: '02 · Scope & Terms',
    title: 'Set Cost & Phases',
    note: 'Freelancer accepts, sets Cost, Phases (1–5) & optional Advance.',
    points: [
      { label: 'Clear Milestones', text: 'Break custom builds into 1 to 5 trackable phases from start to finish.' },
      { label: 'Upfront Costing', text: 'Agree on total price and any optional advance before work begins.' },
      { label: 'No Hidden Fees', text: 'Zero platform listing fee keeps pricing fair for both student and creator.' },
    ],
    image: '/images/about/about-f2-phases.webp',
    imageAlt: 'Checklist clipboard with milestone progress bars, coins, and pencil',
  },
  {
    id: 'f3',
    num: '03',
    eyebrow: '03 · Collaborate',
    title: 'Direct Chat',
    note: 'Telegram & LinkedIn links unlock inside the timeline.',
    points: [
      { label: 'Verified Profile Links', text: 'Only valid LinkedIn and Telegram URLs are accepted on creator profiles.' },
      { label: 'Seamless Coordination', text: 'Discuss revisions, assets, and phase updates without friction.' },
      { label: 'Clean Chat Lifecycle', text: 'Close completed threads cleanly once your final ZIP is downloaded.' },
    ],
    image: '/images/about/about-f3-chat.webp',
    imageAlt: 'Vertical project timeline unlocking paper-plane chat and profile-link cards with message bubbles',
  },
  {
    id: 'f4',
    num: '04',
    eyebrow: '04 · Handover',
    title: 'Verify & Download ZIP',
    note: 'After Final Checkout (Razorpay verified), download ZIP.',
    points: [
      { label: 'Compressed Handover', text: 'Receive packaged source files and deliverables as a clean ZIP archive.' },
      { label: 'Saved in My Project', text: 'Completed freelancer deliveries appear automatically in your My Project page.' },
      { label: 'Avg Rating Update', text: 'Submit a one-time rating to update the creator’s live average score.' },
    ],
    image: '/images/about/about-f4-zip.webp',
    imageAlt: 'Verified payment receipt with security shield beside a download button hovering over an open zippered folder',
  },
];

function ClassicBulletPoints({ points }) {
  if (!points?.length) return null;
  return (
    <ul className="mt-4 pt-4 border-t border-[#edf4f3] space-y-2.5">
      {points.map((pt) => (
        <li
          key={pt.label}
          className="group/pt flex items-start gap-2.5 text-[13px] text-slate-600 leading-relaxed"
        >
          <span
            className="mt-[2px] inline-flex items-center justify-center w-4 h-4 rounded-full bg-[#ebf6f5] border border-[#cfe5e2] text-[#2f7572] shrink-0 transition-transform duration-200 group-hover/pt:translate-x-0.5"
            aria-hidden="true"
          >
            <ArrowRight className="w-2.5 h-2.5 stroke-[2.5]" />
          </span>
          <span>
            <strong className="font-semibold text-slate-800">{pt.label}:</strong>{' '}
            {pt.text}
          </span>
        </li>
      ))}
    </ul>
  );
}

function AlternatingFeatureRows({ items }) {
  return (
    <div className="space-y-10 sm:space-y-14">
      {items.map((item, idx) => {
        const imageOnLeft = idx % 2 === 1;

        if (!item.image) {
          return (
            <div
              key={item.num}
              className="rounded-2xl border border-[#e3eeec] bg-white px-6 py-6 sm:px-8 sm:py-7 shadow-[0_8px_28px_-18px_rgba(47,117,114,0.22)] hover:border-[#b9dcd8] transition-colors duration-200 flex items-center justify-between gap-6"
            >
              <div className="max-w-2xl">
                <div className="inline-flex items-center gap-2.5">
                  <span
                    className="w-6 h-[2px] rounded-full bg-[#2f7572] shrink-0"
                    aria-hidden="true"
                  />
                  <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#2f7572]">
                    {item.eyebrow}
                  </span>
                </div>

                <h3 className="text-base sm:text-xl font-bold text-slate-900 leading-snug tracking-tight mt-2.5">
                  {item.title}
                </h3>

                <p className="text-[13px] sm:text-sm text-slate-600 leading-relaxed mt-2">
                  {item.note}
                </p>

                <ClassicBulletPoints points={item.points} />
              </div>

              <span
                aria-hidden="true"
                className="hidden sm:inline text-4xl sm:text-5xl font-bold tracking-tight text-[#d5eae7] select-none tabular-nums shrink-0"
              >
                {item.num}
              </span>
            </div>
          );
        }

        return (
          <InViewStage
            key={item.num}
            className="grid grid-cols-1 md:grid-cols-12 gap-6 sm:gap-10 lg:gap-14 items-center"
          >
            {/* Classic Editorial Card Column (Left for odd rows, Right for even rows on desktop) */}
            <div
              className={`md:col-span-6 ${
                imageOnLeft ? 'md:order-2' : 'md:order-1'
              } order-2`}
            >
              <div
                className="fyvora-orbit-card"
                style={{ '--orbit-delay': `${idx * -1.1}s` }}
              >
                <div className="fyvora-orbit-card-inner px-6 py-6 sm:px-8 sm:py-7">
                  <div className="inline-flex items-center gap-2.5">
                    <span
                      className="w-6 h-[2px] rounded-full bg-[#2f7572] shrink-0"
                      aria-hidden="true"
                    />
                    <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#2f7572]">
                      {item.eyebrow}
                    </span>
                  </div>

                  <h3 className="text-base sm:text-xl font-bold text-slate-900 leading-snug tracking-tight mt-2.5">
                    {item.title}
                  </h3>

                  <p className="text-[13px] sm:text-sm text-slate-600 leading-relaxed mt-2">
                    {item.note}
                  </p>

                  <ClassicBulletPoints points={item.points} />
                </div>
              </div>
            </div>

                {/* Animated Layered Illustration Column */}
            <div
              className={`md:col-span-6 flex items-center justify-center min-w-0 overflow-x-clip ${
                imageOnLeft ? 'md:order-1' : 'md:order-2'
              } order-1`}
            >
              <AboutIllustration id={item.id} alt={item.imageAlt} />
            </div>
          </InViewStage>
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
    <main className="flex-1 bg-white pb-14 overflow-x-clip">
      {/* Classic Page Header (matches category listing pages) */}
      <div className="bg-white border-b border-[#e5eeee]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
          <BackButton
            onClick={goBackHome}
            label={backLabel}
            variant="box"
            className="mb-4"
          />

          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#5cbdb9]">
                Fyvora Platform
              </p>
              <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 mt-0.5">
                About Fyvora
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 mt-1 max-w-2xl">
                Ready-to-edit store templates and campus freelancing in one hub.
              </p>
            </div>

            {/* Classic Horizontal Stat Bar (hidden for now; flip SHOW_PLATFORM_STATS to true when ready) */}
            {SHOW_PLATFORM_STATS && (
              <div className="inline-grid grid-cols-2 divide-x divide-[#dceae8] rounded-xl border border-[#cde4e1] bg-white shadow-[0_2px_10px_-6px_rgba(47,117,114,0.18)] overflow-hidden shrink-0">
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
            )}
          </div>
        </div>
      </div>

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
