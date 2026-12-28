import React from 'react';
import EmptyPageNotice from '@/components/common/EmptyPageNotice';
import PreviewHeader from '@/components/preview/PreviewHeader';

export default function PortfolioPreviewPage({ params }) {
  const id = typeof params?.id === 'string' ? params.id : '';
  const isFreelancerProfile = id.startsWith('f');
  const previewMeta = {
    id: id || 'portfolio',
    templateTitle: isFreelancerProfile
      ? 'Creator Portfolio'
      : 'Portfolio Showcase',
    isFreelancerProfile,
  };

  return (
    <div className="min-h-screen bg-[#fafdfd] text-slate-800 flex flex-col">
      <PreviewHeader preview={previewMeta} />

      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 py-10 sm:py-14">
        <EmptyPageNotice
          image="/images/categories/cat-portfolio.jpg"
          imageAlt="Personal Portfolio Showcase"
          text="This live preview will be available very shortly."
        />
      </main>
    </div>
  );
}
