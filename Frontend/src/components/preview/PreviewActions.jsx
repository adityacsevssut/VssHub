'use client';

import React, { useState } from 'react';
import { ArrowUpRight, Mail } from 'lucide-react';

export default function PreviewActions({ isFreelancerProfile, price }) {
  const [contactOpen, setContactOpen] = useState(false);

  return (
    <>
      <div className="mt-6 flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={() => setContactOpen((v) => !v)}
          className="px-5 py-2.5 rounded-full bg-[#2f7572] hover:bg-[#245e5b] text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-2 transition-colors"
        >
          <Mail className="w-4 h-4" />
          {contactOpen ? 'Hide Contact Info' : 'Contact Me'}
        </button>
        <a
          href="#preview-projects"
          className="px-5 py-2.5 rounded-full border border-[#cde4e1] hover:border-[#2f7572] text-[#2f7572] text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 transition-colors"
        >
          <span>Explore Work</span>
          <ArrowUpRight className="w-4 h-4" />
        </a>
      </div>

      {contactOpen && (
        <div className="mt-4 p-4 rounded-2xl bg-[#fafdfd] border border-[#dceae8] text-xs sm:text-sm text-slate-600 flex flex-wrap items-center justify-between gap-3">
          <span>
            {isFreelancerProfile
              ? 'Reach out through Fyvora or share project requirements directly.'
              : 'Interactive sample contact drawer ready for your email & LinkedIn links.'}
          </span>
          <span className="font-semibold text-[#2f7572]">
            {isFreelancerProfile
              ? `Starting From: ₹${price}`
              : `Template Price: ₹${price}`}
          </span>
        </div>
      )}
    </>
  );
}
