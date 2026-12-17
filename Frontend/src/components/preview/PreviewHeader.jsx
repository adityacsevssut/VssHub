'use client';

import React from 'react';
import { ArrowLeft, Globe, Sparkles } from 'lucide-react';
import { useFyvora } from '@/context/FyvoraContext';

export default function PreviewHeader({ preview }) {
  const { goBack, previousPath } = useFyvora();
  const fallbackPath = preview?.isFreelancerProfile
    ? '/'
    : preview?.id
      ? `/store/portfolio/product/${preview.id}`
      : '/store/portfolio';

  return (
    <div className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-[#dceae8]">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => goBack(fallbackPath)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-[#cde4e1] hover:border-[#2f7572] text-xs font-semibold text-[#2f7572] transition-colors shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            {previousPath && previousPath !== '/'
              ? 'Back'
              : preview?.isFreelancerProfile
                ? 'Back to Home'
                : 'Back to Product'}
          </button>
          <div className="hidden sm:flex items-center gap-2 text-xs text-slate-500 truncate">
            <Globe className="w-3.5 h-3.5 text-[#5cbdb9] shrink-0" />
            <span className="font-semibold text-slate-800 truncate">
              {preview.templateTitle}
            </span>
            <span>•</span>
            <span>
              {preview.isFreelancerProfile
                ? 'Portfolio & Works'
                : 'Portfolio Website'}
            </span>
          </div>
        </div>

        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#ebf6f5] border border-[#cde4e1] text-[11px] font-semibold text-[#2f7572] shrink-0">
          <Sparkles className="w-3 h-3 text-[#5cbdb9]" />
          {preview.isFreelancerProfile ? 'Verified Portfolio' : 'Live Preview'}
        </span>
      </div>
    </div>
  );
}
