'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ArrowUpRight, Loader2, Star } from 'lucide-react';
import ProtectedImage from '@/components/common/ProtectedImage';
import { CATEGORIES, CUSTOM_TEMPLATE_CATEGORIES } from '@/data/categories';
import { POLICY_PAGES } from '@/data/policies';

export default function Footer({
  currentUser,
  openCategoryPage,
  openCustomTemplatePage,
  goHome,
  openManageAccountPage,
  openFreelancersChatPage,
  openLoginPage,
  openAboutPage,
  myFeedback = null,
  onSubmitFeedback,
  showToast,
}) {
  const [feedbackRating, setFeedbackRating] = useState(5);
  const [hoverRating, setHoverRating] = useState(0);
  const [feedbackMessage, setFeedbackMessage] = useState('');
  const [feedbackBusy, setFeedbackBusy] = useState(false);
  const [rateOnlyBusy, setRateOnlyBusy] = useState(false);

  const linkClass =
    'group/fl inline-flex items-center gap-1 text-left text-[13px] font-medium text-slate-600 hover:text-[#1f4f4d] transition-colors duration-150 cursor-pointer leading-snug';
  const arrowHoverClass =
    'w-3 h-3 text-[#2f7572] opacity-0 -translate-x-1 group-hover/fl:opacity-100 group-hover/fl:translate-x-0 transition-all duration-150 shrink-0';
  const colTitleWrapClass = 'mb-4';
  const colTitleClass =
    'text-[11px] font-semibold uppercase tracking-[0.16em] text-[#2f7572]';

  const hasRated = Boolean(myFeedback);
  const hasFeedbackText = Boolean(myFeedback?.quote && String(myFeedback.quote).trim());
  const lockedRating = hasRated ? Number(myFeedback.rating || 5) : null;
  const activeStar = hasRated ? lockedRating : hoverRating || feedbackRating;

  const handleFeedbackSubmit = async (e) => {
    e.preventDefault();
    if (!currentUser) {
      showToast?.('Please log in first to share your feedback');
      openLoginPage?.('login');
      return;
    }
    if (hasFeedbackText) {
      showToast?.('You have already rated.');
      return;
    }
    const trimmed = feedbackMessage.trim();
    if (trimmed.length < 5) {
      showToast?.('Please write at least 5 characters of feedback');
      return;
    }
    if (!onSubmitFeedback) return;

    setFeedbackBusy(true);
    try {
      const ok = await onSubmitFeedback({
        rating: hasRated ? lockedRating : feedbackRating,
        message: trimmed,
      });
      if (ok) {
        setFeedbackMessage('');
        setHoverRating(0);
      }
    } finally {
      setFeedbackBusy(false);
    }
  };

  const handleRateOnly = async () => {
    if (!currentUser) {
      showToast?.('Please log in first to rate Fyvora');
      openLoginPage?.('login');
      return;
    }
    if (hasRated) {
      showToast?.('You have already rated.');
      return;
    }
    if (!onSubmitFeedback) return;

    setRateOnlyBusy(true);
    try {
      const ok = await onSubmitFeedback({
        rating: feedbackRating,
        message: '',
      });
      if (ok) {
        setHoverRating(0);
      }
    } finally {
      setRateOnlyBusy(false);
    }
  };

  return (
    <footer className="border-t border-[#e4eeec] bg-gradient-to-b from-[#f6fafa] via-[#fbfdfd] to-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-8">
        {/* 6-Column Classic Aesthetic Footer Navigation Sheet */}
        <div className="mb-8 rounded-2xl border border-[#e3eeec] bg-white px-6 py-8 sm:px-8 sm:py-9 lg:px-10 lg:py-10 shadow-[0_12px_36px_-26px_rgba(31,79,77,0.28)]">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-6 mb-7 border-b border-[#edf4f3]">
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#2f7572]">
              Explore Fyvora
            </p>
            <p className="text-xs text-slate-500">
              Digital Store & Verified Campus Talent
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-x-7 gap-y-9">
          {/* 1. Categories */}
          <div className="min-w-0">
            <div className={colTitleWrapClass}>
              <h3 className={colTitleClass}>Categories</h3>
            </div>
            <ul className="space-y-3">
              {CATEGORIES.map((cat) => (
                <li key={cat.id}>
                  <button
                    type="button"
                    onClick={() => openCategoryPage(cat.id)}
                    className={linkClass}
                  >
                    <span>{cat.name}</span>
                    <ArrowUpRight className={arrowHoverClass} aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* 2. Custom Services */}
          <div className="min-w-0">
            <div className={colTitleWrapClass}>
              <h3 className={colTitleClass}>Custom Services</h3>
            </div>
            <ul className="space-y-3">
              {CUSTOM_TEMPLATE_CATEGORIES.map((service) => (
                <li key={service.id}>
                  <button
                    type="button"
                    onClick={() => openCustomTemplatePage?.(service.id)}
                    className={linkClass}
                  >
                    <span>{service.name}</span>
                    <ArrowUpRight className={arrowHoverClass} aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* 3. For Students */}
          <div className="min-w-0">
            <div className={colTitleWrapClass}>
              <h3 className={colTitleClass}>For Students</h3>
            </div>
            <ul className="space-y-3">
              <li>
                <button
                  type="button"
                  onClick={() => openAboutPage?.()}
                  className={linkClass}
                >
                  <span>How Fyvora Works</span>
                  <ArrowUpRight className={arrowHoverClass} aria-hidden="true" />
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => goHome('freelancers-section')}
                  className={linkClass}
                >
                  <span>Browse Freelancers</span>
                  <ArrowUpRight className={arrowHoverClass} aria-hidden="true" />
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() =>
                    currentUser
                      ? openFreelancersChatPage?.()
                      : openLoginPage('login')
                  }
                  className={linkClass}
                >
                  <span>Freelancers (Chat)</span>
                  <ArrowUpRight className={arrowHoverClass} aria-hidden="true" />
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => goHome('about-fyvora-section')}
                  className={linkClass}
                >
                  <span>Why to Choose Fyvora</span>
                  <ArrowUpRight className={arrowHoverClass} aria-hidden="true" />
                </button>
              </li>
            </ul>
          </div>

          {/* 4. For Freelancers */}
          <div className="min-w-0">
            <div className={colTitleWrapClass}>
              <h3 className={colTitleClass}>For Freelancers</h3>
            </div>
            <ul className="space-y-3">
              <li>
                <button
                  type="button"
                  onClick={() =>
                    currentUser
                      ? openManageAccountPage()
                      : openLoginPage('login')
                  }
                  className={linkClass}
                >
                  <span>Become a Freelancer</span>
                  <ArrowUpRight className={arrowHoverClass} aria-hidden="true" />
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() =>
                    currentUser
                      ? openFreelancersChatPage?.()
                      : openLoginPage('login')
                  }
                  className={linkClass}
                >
                  <span>Client Chat Workspace</span>
                  <ArrowUpRight className={arrowHoverClass} aria-hidden="true" />
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() =>
                    currentUser
                      ? openManageAccountPage()
                      : openLoginPage('login')
                  }
                  className={linkClass}
                >
                  <span>Manage Your Account</span>
                  <ArrowUpRight className={arrowHoverClass} aria-hidden="true" />
                </button>
              </li>
            </ul>
          </div>

          {/* 5. Company */}
          <div className="min-w-0">
            <div className={colTitleWrapClass}>
              <h3 className={colTitleClass}>Company</h3>
            </div>
            <ul className="space-y-3">
              <li>
                <button
                  type="button"
                  onClick={() => openAboutPage?.()}
                  className={linkClass}
                >
                  <span>About Fyvora</span>
                  <ArrowUpRight className={arrowHoverClass} aria-hidden="true" />
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => goHome('about-fyvora-section')}
                  className={linkClass}
                >
                  <span>Campus Standards</span>
                  <ArrowUpRight className={arrowHoverClass} aria-hidden="true" />
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => openAboutPage?.()}
                  className={linkClass}
                >
                  <span>What Fyvora Brings Together</span>
                  <ArrowUpRight className={arrowHoverClass} aria-hidden="true" />
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => openLoginPage('login')}
                  className={linkClass}
                >
                  <span>Login</span>
                  <ArrowUpRight className={arrowHoverClass} aria-hidden="true" />
                </button>
              </li>
            </ul>
          </div>

          {/* 6. Terms & Policies */}
          <div className="min-w-0">
            <div className={colTitleWrapClass}>
              <h3 className={colTitleClass}>Terms & Policies</h3>
            </div>
            <ul className="space-y-3">
              {POLICY_PAGES.map((policy) => (
                <li key={policy.slug}>
                  <Link
                    href={`/policies/${policy.slug}`}
                    className={linkClass}
                  >
                    <span>{policy.title}</span>
                    <ArrowUpRight className={arrowHoverClass} aria-hidden="true" />
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          </div>
        </div>

        {/* Classic Student Feedback Card with Small Separate "Rate Fyvora" Button */}
        <div className="mb-8 rounded-xl border border-[#dceae8] bg-[#fafdfd] p-5 sm:p-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-8 items-start">
            <div className="lg:col-span-4 space-y-1.5">
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#2f7572]">
                Student Feedback
              </p>
              <h3 className="text-base sm:text-lg font-bold text-slate-900">
                Share Your Experience
              </h3>
              <p className="text-xs sm:text-[13px] text-slate-500 leading-relaxed">
                Your feedback appears in the Verified Student Feedback section with your name and initial avatar only.
              </p>
            </div>

            {hasFeedbackText ? (
              <div className="lg:col-span-8 rounded-lg border border-[#cde4e1] bg-white px-4 py-4 flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-1 min-w-0">
                  <p className="text-sm font-semibold text-[#2f7572]">
                    You have already rated.
                  </p>
                  <p className="text-xs text-slate-600 line-clamp-2">
                    &ldquo;{myFeedback.quote}&rdquo;
                  </p>
                </div>
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-[#cde4e1] bg-[#ebf6f5] text-xs font-semibold text-[#2f7572] tabular-nums shrink-0">
                  <Star className="w-3.5 h-3.5 fill-[#2f7572] text-[#2f7572]" />
                  <span>{lockedRating}</span>
                </span>
              </div>
            ) : (
              <form
                onSubmit={handleFeedbackSubmit}
                className="lg:col-span-8 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-3.5 sm:gap-4">
                    <div
                      className="flex items-center gap-1"
                      role="group"
                      aria-label="Select rating"
                    >
                      {[1, 2, 3, 4, 5].map((value) => (
                        <button
                          key={value}
                          type="button"
                          onMouseEnter={() => {
                            if (!hasRated) setHoverRating(value);
                          }}
                          onMouseLeave={() => setHoverRating(0)}
                          onClick={() => {
                            if (hasRated) {
                              showToast?.('You have already rated.');
                              return;
                            }
                            setFeedbackRating(value);
                          }}
                          aria-label={`Rate ${value} out of 5`}
                          aria-disabled={hasRated}
                          className={`p-0.5 rounded transition-colors ${
                            hasRated
                              ? 'cursor-not-allowed'
                              : 'hover:bg-[#ebf6f5] cursor-pointer'
                          }`}
                        >
                          <Star
                            className={`w-5 h-5 transition-colors ${
                              value <= activeStar
                                ? 'fill-[#2f7572] text-[#2f7572]'
                                : 'text-slate-300'
                            }`}
                          />
                        </button>
                      ))}
                    </div>

                    {hasRated ? (
                      <span className="px-2.5 py-0.5 rounded-full bg-[#ebf6f5] border border-[#cde4e1] text-[11px] font-semibold text-[#2f7572]">
                        You have rated
                      </span>
                    ) : (
                      <button
                        type="button"
                        disabled={feedbackBusy || rateOnlyBusy}
                        onClick={handleRateOnly}
                        className="px-2.5 py-1 rounded-full border border-[#2f7572] bg-white hover:bg-[#ebf6f5] text-[#2f7572] text-[11px] font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer disabled:opacity-60 whitespace-nowrap"
                      >
                        {rateOnlyBusy && (
                          <Loader2 className="w-3 h-3 animate-spin" />
                        )}
                        <span>Rate Fyvora</span>
                      </button>
                    )}
                  </div>

                  <span className="text-[11px] text-slate-400 tabular-nums">
                    {feedbackMessage.length}/500
                  </span>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-end gap-3">
                  <textarea
                    rows={2}
                    maxLength={500}
                    value={feedbackMessage}
                    onChange={(e) => setFeedbackMessage(e.target.value)}
                    placeholder={
                      currentUser
                        ? 'Write a short review about Fyvora...'
                        : 'Log in to share your feedback with fellow students...'
                    }
                    aria-label="Student feedback message"
                    className="flex-1 w-full rounded-lg border border-[#d5e3e1] bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#2f7572] focus:ring-2 focus:ring-[#2f7572]/10 resize-none"
                  />

                  <button
                    type="submit"
                    disabled={feedbackBusy || rateOnlyBusy}
                    className="h-10 px-5 rounded-lg bg-[#2f7572] hover:bg-[#245e5b] active:scale-[0.99] text-white text-xs sm:text-sm font-medium inline-flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-60 shrink-0 whitespace-nowrap"
                  >
                    {feedbackBusy && <Loader2 className="w-4 h-4 animate-spin" />}
                    <span>Submit Feedback</span>
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>

        {/* Bottom Baseline Bar */}
        <div className="pt-6 border-t border-[#e5eeee] flex flex-col lg:flex-row lg:items-center gap-4">
          <div className="lg:flex-1 flex flex-wrap items-center justify-center lg:justify-start gap-3 sm:gap-4 text-center lg:text-left">
            <button
              type="button"
              onClick={() => goHome()}
              aria-label="Fyvora Home"
              onContextMenu={(e) => e.preventDefault()}
              className="block w-16 sm:w-20 focus:outline-none hover:opacity-90 transition-opacity cursor-pointer protected-media shrink-0"
            >
              <ProtectedImage
                src="/images/brand/fyvora-logo-transparent.png"
                alt="FYVORA"
                className="w-full h-auto object-contain select-none"
              />
            </button>
            <p className="text-xs sm:text-[13px] text-slate-500">
              © Fyvora · Built for University Students {new Date().getFullYear()}
            </p>
          </div>

          <div
            data-footer-socials="true"
            className="flex items-center justify-center gap-2 shrink-0"
          >
            <a
              href="https://www.linkedin.com"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Fyvora on LinkedIn"
              title="LinkedIn"
              className="w-8 h-8 rounded-full inline-flex items-center justify-center text-[#2f7572] hover:bg-[#ebf6f5] hover:text-[#1f5552] transition-colors"
            >
              <svg viewBox="0 0 24 24" fill="currentColor" className="w-[18px] h-[18px]" aria-hidden="true">
                <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z" />
              </svg>
            </a>
            <a
              href="https://x.com"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Fyvora on X"
              title="X"
              className="w-8 h-8 rounded-full inline-flex items-center justify-center text-[#2f7572] hover:bg-[#ebf6f5] hover:text-[#1f5552] transition-colors"
            >
              <svg viewBox="0 0 24 24" fill="currentColor" className="w-[16px] h-[16px]" aria-hidden="true">
                <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
              </svg>
            </a>
            <a
              href="https://www.instagram.com"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Fyvora on Instagram"
              title="Instagram"
              className="w-8 h-8 rounded-full inline-flex items-center justify-center text-[#2f7572] hover:bg-[#ebf6f5] hover:text-[#1f5552] transition-colors"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-[17px] h-[17px]" aria-hidden="true">
                <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
                <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
              </svg>
            </a>
          </div>

          <div className="hidden lg:block lg:flex-1" aria-hidden="true" />
        </div>
      </div>
    </footer>
  );
}
