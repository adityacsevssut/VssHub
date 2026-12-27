'use client';

import React, { useEffect, useState } from 'react';
import { Loader2, Star, X } from 'lucide-react';

const RATING_LABELS = {
  1: 'Poor',
  2: 'Fair',
  3: 'Good',
  4: 'Very Good',
  5: 'Excellent',
};

export default function RateFreelancerModal({
  isOpen,
  freelancerName,
  projectTitle,
  isBusy = false,
  onClose,
  onSubmit,
}) {
  const [rating, setRating] = useState(5);
  const [hovered, setHovered] = useState(0);
  const [reviewText, setReviewText] = useState('');

  useEffect(() => {
    if (!isOpen) {
      setRating(5);
      setHovered(0);
      setReviewText('');
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const activeStar = hovered || rating;

  const handleSubmit = async (e) => {
    e.preventDefault();
    await onSubmit?.({ rating, reviewText: reviewText.trim() });
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="fyvora-rate-title"
      className="fixed inset-0 z-[70] flex items-center justify-center p-4"
    >
      <div
        onClick={onClose}
        className="fixed inset-0 bg-slate-900/45 backdrop-blur-[1.5px]"
        aria-hidden="true"
      />

      <div className="relative z-10 w-full max-w-[420px] rounded-xl bg-white border border-[#dceae8] shadow-[0_20px_50px_-20px_rgba(15,23,42,0.3)] overflow-hidden">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close rating modal"
          className="absolute top-4 right-4 p-1.5 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="px-7 pt-7 pb-5 border-b border-[#edf3f2]">
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#2f7572]">
            FYVORA
          </p>
          <h2
            id="fyvora-rate-title"
            className="mt-1.5 text-xl font-semibold tracking-tight text-slate-900"
          >
            Rate {freelancerName || 'Freelancer'}
          </h2>
          {projectTitle && (
            <p className="mt-1 text-xs text-slate-500 truncate">
              Completed Project: <span className="font-medium text-slate-700">{projectTitle}</span>
            </p>
          )}
        </div>

        <form onSubmit={handleSubmit} className="px-7 py-6 space-y-5">
          <div>
            <p className="text-xs font-semibold text-slate-700 mb-2.5">
              Your Rating
            </p>
            <div className="flex items-center gap-2">
              {[1, 2, 3, 4, 5].map((value) => (
                <button
                  key={value}
                  type="button"
                  onMouseEnter={() => setHovered(value)}
                  onMouseLeave={() => setHovered(0)}
                  onClick={() => setRating(value)}
                  aria-label={`Rate ${value} out of 5`}
                  className="p-1 rounded-md hover:bg-[#f4fbfa] transition-colors cursor-pointer"
                >
                  <Star
                    className={`w-7 h-7 transition-colors ${
                      value <= activeStar
                        ? 'fill-[#2f7572] text-[#2f7572]'
                        : 'text-slate-300'
                    }`}
                  />
                </button>
              ))}
              <span className="ml-2 text-xs font-semibold text-[#2f7572]">
                {RATING_LABELS[activeStar]} ({activeStar}/5)
              </span>
            </div>
          </div>

          <div>
            <label
              htmlFor="fyvora-review-input"
              className="block text-xs font-semibold text-slate-700 mb-1.5"
            >
              Short Review <span className="font-normal text-slate-400">(optional)</span>
            </label>
            <textarea
              id="fyvora-review-input"
              rows={3}
              maxLength={500}
              value={reviewText}
              onChange={(e) => setReviewText(e.target.value)}
              placeholder="Share how your experience and project delivery went..."
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#d5e3e1] bg-white text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#2f7572] focus:ring-2 focus:ring-[#2f7572]/10 resize-none"
            />
            <p className="mt-1 text-right text-[11px] text-slate-400 tabular-nums">
              {reviewText.length}/500
            </p>
          </div>

          <div className="pt-1 flex items-center gap-2.5">
            <button
              type="button"
              disabled={isBusy}
              onClick={onClose}
              className="flex-1 py-2.5 rounded-md border border-[#d5e3e1] hover:border-slate-300 bg-white text-slate-700 text-sm font-medium transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isBusy}
              className="flex-1 py-2.5 rounded-md bg-[#2f7572] hover:bg-[#245e5b] text-white text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-60"
            >
              {isBusy && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>Submit Rating</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
