'use client';

import React from 'react';
import ProtectedImage from '@/components/common/ProtectedImage';

export default function EmptyPageNotice({
  image,
  imageAlt = 'Fyvora preview',
  text = 'This item will be available very shortly.',
  compact = false,
}) {
  return (
    <div
      className={`text-center border border-[#dceae8] rounded-2xl bg-[#fafdfd] px-5 ${
        compact ? 'py-8 sm:py-10' : 'py-12 sm:py-14'
      }`}
    >
      <div
        onContextMenu={(e) => e.preventDefault()}
        className="relative mx-auto w-24 sm:w-28 aspect-[4/3] rounded-xl overflow-hidden border border-[#dceae8] bg-[#ebf6f5] protected-media"
      >
        <ProtectedImage
          src={image}
          alt={imageAlt}
          className="w-full h-full object-cover"
        />
      </div>

      <p className="mt-3.5 text-xs sm:text-sm font-medium text-[#2f7572]">
        {text}
      </p>
    </div>
  );
}
