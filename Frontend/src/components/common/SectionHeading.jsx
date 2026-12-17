import React from 'react';

export default function SectionHeading({ children, className = '' }) {
  return (
    <h2
      className={`text-lg sm:text-2xl font-bold uppercase tracking-wider text-[#2f7572] ${className}`}
    >
      {children}
    </h2>
  );
}
