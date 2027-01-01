'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Loader2, MessageSquareText, RefreshCw, Star } from 'lucide-react';
import { apiRequest } from '@/lib/apiClient';

function formatFeedbackDate(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

function FiveStarRow({ rating = 0, sizeClass = 'w-4 h-4' }) {
  const filledCount = Math.max(0, Math.min(5, Math.round(Number(rating) || 0)));
  return (
    <span
      className="inline-flex items-center gap-0.5 shrink-0"
      aria-label={`${filledCount} out of 5 stars`}
    >
      {[1, 2, 3, 4, 5].map((n) => (
        <Star
          key={n}
          className={`${sizeClass} ${
            n <= filledCount ? 'fill-[#1f4f4d] text-[#1f4f4d]' : 'text-slate-200'
          }`}
        />
      ))}
    </span>
  );
}

export default function UserFeedbacksTab({ showToast }) {
  const [feedbacks, setFeedbacks] = useState([]);
  const [summary, setSummary] = useState({
    total: 0,
    withMessage: 0,
    ratingOnly: 0,
    avgRating: 0,
  });
  const [loading, setLoading] = useState(true);
  const [filterMode, setFilterMode] = useState('all'); // 'all' | 'written' | 'rating-only'

  const loadFeedbacks = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiRequest('/feedback/dev');
      const list = Array.isArray(res?.data?.feedbacks)
        ? res.data.feedbacks
        : [];
      setFeedbacks(list);
      setSummary({
        total: Number(res?.data?.summary?.total ?? list.length),
        withMessage: Number(res?.data?.summary?.withMessage ?? 0),
        ratingOnly: Number(res?.data?.summary?.ratingOnly ?? 0),
        avgRating: Number(res?.data?.summary?.avgRating ?? 0),
      });
    } catch (err) {
      showToast?.(err?.message || 'Could not load user feedback.');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadFeedbacks();
  }, [loadFeedbacks]);

  const filteredFeedbacks = useMemo(() => {
    if (filterMode === 'written') {
      return feedbacks.filter((f) => f.quote && String(f.quote).trim().length > 0);
    }
    if (filterMode === 'rating-only') {
      return feedbacks.filter((f) => !f.quote || String(f.quote).trim().length === 0);
    }
    return feedbacks;
  }, [feedbacks, filterMode]);

  return (
    <div className="space-y-5">
      {/* Classic Summary Metrics */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="rounded-md border border-slate-200 bg-white px-4 py-3.5">
          <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">
            Total Feedback
          </p>
          <p className="text-xl font-bold text-slate-900 tabular-nums mt-1">
            {summary.total}
          </p>
        </div>

        <div className="rounded-md border border-slate-200 bg-white px-4 py-3.5">
          <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">
            Average Rating
          </p>
          <div className="mt-1.5 flex items-center gap-2 flex-wrap">
            <FiveStarRow rating={summary.avgRating} sizeClass="w-3.5 h-3.5" />
            <span className="text-sm font-bold text-[#1f4f4d] tabular-nums">
              {summary.total > 0 ? summary.avgRating.toFixed(1) : '—'}
            </span>
          </div>
        </div>

        <div className="rounded-md border border-slate-200 bg-white px-4 py-3.5">
          <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">
            Written Reviews
          </p>
          <p className="text-xl font-bold text-slate-900 tabular-nums mt-1">
            {summary.withMessage}
          </p>
        </div>

        <div className="rounded-md border border-slate-200 bg-white px-4 py-3.5">
          <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">
            Rating Only
          </p>
          <p className="text-xl font-bold text-slate-900 tabular-nums mt-1">
            {summary.ratingOnly}
          </p>
        </div>
      </div>

      {/* Filter & Refresh Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2">
          {[
            { id: 'all', label: `All (${summary.total})` },
            { id: 'written', label: `With Message (${summary.withMessage})` },
            { id: 'rating-only', label: `Rating Only (${summary.ratingOnly})` },
          ].map((tab) => {
            const active = filterMode === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilterMode(tab.id)}
                className={`h-8 px-3 rounded-md border text-xs font-semibold transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#1f4f4d] border-[#183d3b] text-white'
                    : 'bg-white border-slate-300 text-slate-700 hover:border-[#1f4f4d] hover:text-[#1f4f4d]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={loadFeedbacks}
          disabled={loading}
          className="h-8 px-3 rounded-md border border-slate-300 bg-white hover:border-[#1f4f4d] text-xs font-medium text-slate-700 hover:text-[#1f4f4d] inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-60"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh</span>
        </button>
      </div>

      {/* Feedback Cards */}
      {loading ? (
        <div className="rounded-md border border-slate-200 bg-white py-14 flex flex-col items-center justify-center gap-2 text-slate-500 text-xs">
          <Loader2 className="w-5 h-5 animate-spin text-[#1f4f4d]" />
          <span>Loading user feedback...</span>
        </div>
      ) : filteredFeedbacks.length === 0 ? (
        <div className="rounded-md border border-slate-200 bg-white py-14 px-6 text-center space-y-2">
          <div className="w-10 h-10 rounded-md bg-slate-100 border border-slate-200 text-[#1f4f4d] flex items-center justify-center mx-auto">
            <MessageSquareText className="w-4 h-4" />
          </div>
          <p className="text-sm font-bold text-slate-900">
            No user feedback found
          </p>
          <p className="text-xs text-slate-500">
            Feedback submitted from the homepage footer will appear here.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredFeedbacks.map((fb) => {
            const hasQuote = Boolean(fb.quote && String(fb.quote).trim());
            return (
              <article
                key={fb.id}
                className="rounded-md border border-slate-200 bg-white p-5 flex flex-col justify-between gap-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)]"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-md bg-[#1f4f4d] border border-[#183d3b] text-white font-semibold text-sm flex items-center justify-center shrink-0">
                        {(fb.name?.trim()?.[0] || 'U').toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-slate-900 truncate">
                          {fb.name}
                        </p>
                        <p className="text-[11px] text-slate-500 truncate">
                          {fb.meta}
                        </p>
                      </div>
                    </div>

                    <FiveStarRow rating={fb.rating} />
                  </div>

                  {hasQuote ? (
                    <p className="text-xs sm:text-sm text-slate-700 leading-relaxed bg-slate-50 border border-slate-200 rounded-md px-3.5 py-2.5 text-justify [hyphens:auto]">
                      &ldquo;{fb.quote}&rdquo;
                    </p>
                  ) : (
                    <span className="inline-flex items-center px-2.5 py-1 rounded border border-slate-200 bg-slate-50 text-[11px] font-medium text-slate-500">
                      Rating only (no written message)
                    </span>
                  )}
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2 text-[11px] text-slate-500">
                  <span className="truncate">{fb.email || '—'}</span>
                  <span className="tabular-nums shrink-0">
                    {formatFeedbackDate(fb.createdAt)}
                  </span>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
