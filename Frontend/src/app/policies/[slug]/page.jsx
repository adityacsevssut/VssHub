'use client';

import React from 'react';
import { notFound, useParams } from 'next/navigation';
import BackButton from '@/components/common/BackButton';
import { useFyvora } from '@/context/FyvoraContext';
import { getPolicyBySlug } from '@/data/policies';

export default function PolicyPage() {
  const params = useParams();
  const slug = typeof params?.slug === 'string' ? params.slug : '';
  const policy = getPolicyBySlug(slug);
  const { goHome } = useFyvora();

  if (!policy) {
    notFound();
  }

  return (
    <main className="flex-1 bg-white">
      {/* Header matching Category Item Listing page */}
      <div className="bg-white border-b border-[#e5eeee]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-7 sm:pt-8 sm:pb-9">
          <BackButton
            onClick={() => goHome()}
            label="Back to Home"
            variant="box"
            className="mb-4"
          />

          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#5cbdb9]">
              Terms & Policies
            </p>
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 mt-0.5">
              {policy.title}
            </h1>
          </div>
        </div>
      </div>

      {/* Placeholder notice until policy content is published */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24">
        <div className="rounded-xl border border-[#e5eeee] bg-[#fafdfd] py-14 px-6 text-center">
          <p className="text-sm sm:text-base font-medium text-slate-600">
            It will be added soon.
          </p>
        </div>
      </div>
    </main>
  );
}
