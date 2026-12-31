'use client';

import React, { useState } from 'react';
import { Cpu, Layers } from 'lucide-react';

export default function PreviewGallery({ projects }) {
  const categories = [
    'All',
    ...Array.from(new Set(projects.map((p) => p.category))),
  ];
  const [activeTab, setActiveTab] = useState('All');

  const visibleProjects =
    activeTab === 'All'
      ? projects
      : projects.filter((p) => p.category === activeTab);

  return (
    <section id="preview-projects" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
          <Layers className="w-4 h-4 text-[#2f7572]" />
          <span>Featured Work</span>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setActiveTab(cat)}
              className={`px-3 py-1 rounded-full text-xs font-semibold border transition-colors ${
                activeTab === cat
                  ? 'bg-[#2f7572] border-[#2f7572] text-white'
                  : 'bg-white border-[#dceae8] text-slate-600 hover:border-[#5cbdb9]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {visibleProjects.map((proj) => (
          <div
            key={proj.title}
            className="bg-white border border-[#dceae8] hover:border-[#5cbdb9] rounded-2xl p-5 flex flex-col justify-between gap-4 transition-colors"
          >
            <div>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#ebf6f5] text-[#2f7572] text-[11px] font-semibold">
                <Cpu className="w-3 h-3" />
                {proj.category}
              </span>
              <h2 className="text-base font-bold text-slate-900 mt-2.5">
                {proj.title}
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 mt-1.5 leading-relaxed text-justify [hyphens:auto]">
                {proj.summary}
              </p>
            </div>
            <p className="text-xs font-semibold text-[#2f7572] pt-3 border-t border-[#eef5f4]">
              {proj.metrics}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}
