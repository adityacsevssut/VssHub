'use client';

import React from 'react';

/** Shimmer skeleton matching the Homepage portrait freelancer card (`aspect-[5/6]`). */
export function FreelancerPortraitSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="relative aspect-[5/6] w-full rounded-2xl border border-[#e3eeec] bg-slate-200/75 overflow-hidden animate-pulse"
    >
      <div className="absolute inset-x-0 bottom-0 p-3.5 space-y-2 bg-gradient-to-t from-slate-300/70 via-slate-200/30 to-transparent">
        <div className="flex items-center justify-between gap-2">
          <div className="h-4 w-2/3 rounded bg-white/75" />
          <div className="h-4 w-10 rounded-md bg-white/75 shrink-0" />
        </div>
        <div className="h-3 w-1/2 rounded bg-white/65" />
        <div className="h-2.5 w-3/4 rounded bg-white/55" />
      </div>
    </div>
  );
}

/** Shimmer skeleton matching Store Category item listing card (`aspect-[4/3]`). */
export function ProductGridCardSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="rounded-xl border border-[#e5eeee] bg-white overflow-hidden flex flex-col animate-pulse"
    >
      <div className="aspect-[4/3] w-full bg-slate-200/75" />
      <div className="p-3 sm:p-4 flex-1 flex flex-col gap-2.5">
        <div className="h-3 w-20 rounded bg-slate-200/80" />
        <div className="h-4 w-4/5 rounded bg-slate-200" />
        <div className="h-3 w-3/5 rounded bg-slate-200/70" />
        <div className="mt-auto pt-3 border-t border-[#edf3f2] flex items-center justify-between gap-2">
          <div className="h-4 w-16 rounded bg-slate-200" />
          <div className="h-7 w-7 rounded-full bg-slate-200/90" />
        </div>
      </div>
    </div>
  );
}

/** Shimmer skeleton matching Custom Projects extended freelancer gig card (`aspect-[16/10]`). */
export function FreelancerGigCardSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="w-full rounded-xl border border-[#dceae8] bg-white overflow-hidden flex flex-col animate-pulse"
    >
      <div className="aspect-[16/10] w-full bg-slate-200/75" />
      <div className="p-4 flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5 min-w-0 flex-1">
            <div className="w-8 h-8 rounded-full bg-slate-200 shrink-0" />
            <div className="space-y-1.5 flex-1">
              <div className="h-3.5 w-28 rounded bg-slate-200" />
              <div className="h-2.5 w-36 rounded bg-slate-200/70" />
            </div>
          </div>
          <div className="h-3.5 w-9 rounded bg-slate-200" />
        </div>
        <div className="space-y-2">
          <div className="h-4 w-3/4 rounded bg-slate-200" />
          <div className="h-3 w-full rounded bg-slate-200/70" />
        </div>
        <div className="pt-3 border-t border-[#edf3f2] space-y-3">
          <div className="flex items-center justify-between">
            <div className="h-3.5 w-28 rounded bg-slate-200" />
            <div className="h-3 w-16 rounded bg-slate-200/70" />
          </div>
          <div className="flex gap-2.5">
            <div className="h-9 flex-[1.3] rounded-lg bg-slate-200" />
            <div className="h-9 flex-1 rounded-lg bg-slate-200/75" />
          </div>
        </div>
      </div>
    </div>
  );
}
