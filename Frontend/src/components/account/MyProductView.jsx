'use client';

import React from 'react';
import {
  CheckCircle2,
  Download,
  ExternalLink,
  FileArchive,
  Package,
} from 'lucide-react';
import BackButton from '@/components/common/BackButton';
import EmptyPageNotice from '@/components/common/EmptyPageNotice';
import ProtectedImage from '@/components/common/ProtectedImage';
import { triggerAllPurchasedZipDownload } from '@/utils/zipBuilder';

export default function MyProductView({
  purchasedProducts = [],
  backLabel = 'Back to Home',
  goBack,
  goHome,
  openProductPage,
  downloadProductZip,
  showToast,
}) {
  return (
    <main className="flex-1 bg-[#f7faf9] pb-16">
      {/* Page Header */}
      <div className="bg-white border-b border-[#e5eeee]">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
          <BackButton onClick={goBack} label={backLabel} variant="box" className="mb-4" />

          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#5cbdb9]">
                Your Digital Library
              </p>
              <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 mt-0.5">
                My Product
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 mt-1">
                Verified templates, sheets, and ZIP archives ready to download anytime.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#ebf6f5] border border-[#cde4e1] text-xs font-semibold text-[#2f7572]">
                <Package className="w-3.5 h-3.5" />
                <span>
                  {purchasedProducts.length}{' '}
                  {purchasedProducts.length === 1 ? 'Purchased File' : 'Purchased Files'}
                </span>
              </div>

              {purchasedProducts.length > 1 && (
                <button
                  type="button"
                  onClick={() => {
                    triggerAllPurchasedZipDownload(purchasedProducts);
                    showToast('Downloading complete My Product ZIP bundle');
                  }}
                  className="px-4 py-2 rounded-full bg-[#2f7572] hover:bg-[#245e5b] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download All ZIP</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        {purchasedProducts.length === 0 ? (
          <div className="bg-white border border-[#dceae8] rounded-2xl p-6 sm:p-10 text-center space-y-5">
            <EmptyPageNotice
              image="/images/banners/hero-desktop.jpg"
              imageAlt="My Product Downloads"
              text="No purchased products yet. Complete checkout on any store item to unlock its ZIP file here."
              compact
            />
            <div>
              <button
                type="button"
                onClick={() => goHome('services-section')}
                className="px-6 py-2.5 rounded-full bg-[#fbe3e8] hover:bg-[#f6d3db] text-[#2f7572] text-sm font-semibold transition-colors cursor-pointer"
              >
                Browse Templates
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {purchasedProducts.map((item) => (
              <div
                key={item.id}
                className="bg-white border border-[#dceae8] hover:border-[#5cbdb9] rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-[0_6px_22px_-16px_rgba(47,117,114,0.2)] transition-colors"
              >
                <div className="flex items-start sm:items-center gap-4 min-w-0">
                  <div
                    onClick={() => openProductPage(item)}
                    onContextMenu={(e) => e.preventDefault()}
                    className="w-20 h-20 sm:w-24 sm:h-20 rounded-xl border border-[#e5eeee] bg-[#f8fbfb] overflow-hidden shrink-0 cursor-pointer protected-media"
                  >
                    <ProtectedImage
                      src={item.image}
                      alt={item.title}
                      className="w-full h-full object-cover"
                    />
                  </div>

                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#ebf6f5] border border-[#cde4e1] text-[10px] sm:text-[11px] font-semibold text-[#2f7572]">
                        <CheckCircle2 className="w-3 h-3" />
                        <span>Payment Verified</span>
                      </span>
                      {item.orderId && (
                        <span className="text-[11px] font-medium text-slate-500">
                          Order {item.orderId}
                        </span>
                      )}
                      <span className="text-[11px] font-medium text-slate-400">
                        · {item.format || 'Digital File'}
                      </span>
                    </div>

                    <h2
                      onClick={() => openProductPage(item)}
                      className="text-sm sm:text-base font-bold text-slate-900 hover:text-[#2f7572] transition-colors cursor-pointer line-clamp-2"
                    >
                      {item.title}
                    </h2>

                    <div className="flex items-center gap-2 text-xs text-slate-500">
                      <FileArchive className="w-3.5 h-3.5 text-[#2f7572] shrink-0" />
                      <span>
                        ZIP Archive Ready
                        {item.purchasedAt
                          ? ` · Unlocked ${new Date(item.purchasedAt).toLocaleDateString('en-IN', {
                              day: '2-digit',
                              month: 'short',
                              year: 'numeric',
                            })}`
                          : ''}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap sm:flex-nowrap items-center gap-2.5 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-[#eef5f4]">
                  {item.demoUrl && (
                    <a
                      href={item.demoUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-4 py-2 rounded-full border border-[#cde4e1] hover:border-[#2f7572] bg-white text-xs font-semibold text-[#2f7572] inline-flex items-center gap-1.5 transition-colors"
                    >
                      <span>Live Preview</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}

                  <button
                    type="button"
                    onClick={() => downloadProductZip(item)}
                    className="flex-1 sm:flex-initial px-5 py-2.5 rounded-full bg-[#2f7572] hover:bg-[#245e5b] text-white text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 shadow-sm transition-colors cursor-pointer"
                  >
                    <Download className="w-4 h-4" />
                    <span>Download ZIP</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
