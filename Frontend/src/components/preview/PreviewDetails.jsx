import React from 'react';
import { CheckCircle2, Terminal } from 'lucide-react';
import PreviewActions from '@/components/preview/PreviewActions';

export default function PreviewDetails({ preview }) {
  return (
    <>
      {/* Hero */}
      <section className="bg-white border border-[#dceae8] rounded-3xl p-6 sm:p-10 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#ebf6f5] text-[#2f7572] text-xs font-semibold">
            <CheckCircle2 className="w-3.5 h-3.5 text-[#5cbdb9]" />
            {preview.badge}
          </span>
          <span className="text-xs font-medium text-slate-500">
            {preview.isFreelancerProfile
              ? 'Freelancer Portfolio & Works'
              : 'Format: Website'}
          </span>
        </div>

        <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#5cbdb9]">
          {preview.ownerName}
        </p>
        <h1 className="text-2xl sm:text-4xl font-bold text-slate-900 mt-2 leading-tight">
          {preview.headline}
        </h1>
        <p className="text-sm sm:text-base text-slate-600 mt-3 max-w-2xl leading-relaxed text-justify [hyphens:auto]">
          {preview.subline}
        </p>

        <PreviewActions
          isFreelancerProfile={preview.isFreelancerProfile}
          price={preview.price}
        />

        {/* Key Stats */}
        <div className="mt-8 pt-6 border-t border-[#eef5f4] grid grid-cols-3 gap-4">
          {preview.stats.map((st) => (
            <div key={st.label}>
              <p className="text-xl sm:text-2xl font-bold text-[#2f7572]">
                {st.value}
              </p>
              <p className="text-[11px] sm:text-xs text-slate-500 mt-0.5">
                {st.label}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Skills Strip */}
      <section className="bg-white border border-[#dceae8] rounded-2xl p-5 sm:p-6">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#2f7572] mb-3.5">
          <Terminal className="w-4 h-4 text-[#5cbdb9]" />
          <span>Core Capabilities</span>
        </div>
        <div className="flex flex-wrap gap-2">
          {preview.skills.map((skill) => (
            <span
              key={skill}
              className="px-3.5 py-1.5 rounded-full border border-[#dceae8] bg-[#fafdfd] text-xs font-medium text-slate-700"
            >
              {skill}
            </span>
          ))}
        </div>
      </section>
    </>
  );
}
