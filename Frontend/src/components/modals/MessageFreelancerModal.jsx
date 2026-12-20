'use client';

import React from 'react';
import { Send, X } from 'lucide-react';

export default function MessageFreelancerModal({
  selectedFreelancer,
  hireTitle = '',
  setHireTitle,
  hireMessage,
  setHireMessage,
  onClose,
  onSubmit,
}) {
  if (!selectedFreelancer) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        onClick={onClose}
        className="fixed inset-0 bg-slate-900/40 backdrop-blur-[1px]"
      />
      <div className="relative bg-white rounded-2xl border border-[#e5eeee] max-w-md w-full p-6 shadow-xl z-10">
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 rounded-full hover:bg-[#ebf6f5] text-slate-600"
        >
          <X className="w-4 h-4" />
        </button>
        <div className="flex items-center gap-3.5 mb-4 pr-6">
          {selectedFreelancer.avatar ? (
            <img
              src={selectedFreelancer.avatar}
              alt={selectedFreelancer.name}
              className="w-14 h-14 rounded-full object-cover object-top border border-[#e5eeee] shrink-0"
            />
          ) : (
            <div className="w-14 h-14 rounded-full bg-[#ebf6f5] border border-[#dceae8] text-[#2f7572] font-bold text-lg flex items-center justify-center shrink-0">
              {(selectedFreelancer.name?.trim()?.[0] || 'F').toUpperCase()}
            </div>
          )}
          <div className="min-w-0">
            <h3 className="text-base font-bold text-slate-900 truncate">
              Request {selectedFreelancer.name}
            </h3>
            <p className="text-xs font-medium text-[#2f7572] truncate">
              {selectedFreelancer.role} • {selectedFreelancer.branch}
            </p>
            <p className="text-xs text-slate-500 mt-0.5 truncate">
              {selectedFreelancer.hostel}
            </p>
          </div>
        </div>

        <form onSubmit={onSubmit} className="space-y-3.5">
          {typeof setHireTitle === 'function' && (
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Project Title
              </label>
              <input
                type="text"
                value={hireTitle}
                onChange={(e) => setHireTitle(e.target.value)}
                placeholder="e.g. Personal Portfolio Website"
                className="w-full px-3.5 py-2 rounded-xl border border-[#dceae8] text-sm focus:outline-none focus:border-[#5cbdb9]"
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              What custom requirement can {selectedFreelancer.name} help you
              with?
            </label>
            <textarea
              rows={4}
              required
              value={hireMessage}
              onChange={(e) => setHireMessage(e.target.value)}
              placeholder="Share your custom template or project idea, deadline, and references..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#dceae8] text-sm focus:outline-none focus:border-[#5cbdb9]"
            />
          </div>

          <div className="flex items-center justify-between text-xs text-slate-500 px-0.5">
            <span>Starting From</span>
            <span className="font-semibold text-[#2f7572]">
              {selectedFreelancer.price}
            </span>
          </div>

          <button
            type="submit"
            className="w-full py-2.5 rounded-full bg-[#fbe3e8] hover:bg-[#f6d3db] text-[#2f7572] text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <Send className="w-4 h-4" />
            <span>Send Request</span>
          </button>
        </form>
      </div>
    </div>
  );
}
