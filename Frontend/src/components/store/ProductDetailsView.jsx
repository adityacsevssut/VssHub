'use client';

import React from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Download,
  ExternalLink,
  Heart,
  ShoppingBag,
  Star,
} from 'lucide-react';
import BackButton from '@/components/common/BackButton';
import ProtectedImage from '@/components/common/ProtectedImage';
import { CATEGORIES } from '@/data/categories';
import { formatBytes } from '@/utils/zipCompressor';

export default function ProductDetailsView({
  selectedProduct,
  products,
  productImgIndex,
  setProductImgIndex,
  productSwipeRef,
  wishlistedProducts,
  cart,
  purchasedProductIds = [],
  totalItems,
  goBackFromProduct,
  setBagOpen,
  toggleWishlist,
  downloadFreeProduct,
  addToCart,
  openProductPage,
}) {
  const previewImages =
    selectedProduct.categoryId === 'dsa-coding' ||
    selectedProduct.categoryId === 'personal-portfolio'
      ? [selectedProduct.image]
      : selectedProduct.images?.length > 0
        ? selectedProduct.images
        : [selectedProduct.image];
  const safeIdx = productImgIndex % previewImages.length;
  const isFreeItem = Number(selectedProduct.price) === 0;
  const discountPct =
    !isFreeItem && selectedProduct.originalPrice > selectedProduct.price
      ? Math.round(
          ((selectedProduct.originalPrice - selectedProduct.price) /
            selectedProduct.originalPrice) *
            100
        )
      : 0;
  const couponPrice = isFreeItem
    ? 0
    : Math.max(1, Math.round(selectedProduct.price * 0.9));
  const isSaved = !!wishlistedProducts[selectedProduct.id];
  const inBagItem = cart.find((c) => c.id === selectedProduct.id);
  const isPurchased = purchasedProductIds.includes(selectedProduct.id);
  const productCat = CATEGORIES.find((c) => c.id === selectedProduct.categoryId);
  const relatedItems = products
    .filter(
      (p) =>
        p.categoryId === selectedProduct.categoryId &&
        p.id !== selectedProduct.id
    )
    .slice(0, 4);

  return (
    <main className="flex-1 bg-white pb-24 sm:pb-14">
      {/* Top Header & Back Button (Matches Product Page Design) */}
      <div className="bg-[#ebf6f5] border-b border-[#dceae8]">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-4 sm:py-5 flex items-center justify-between gap-3">
          <BackButton onClick={goBackFromProduct} label="Back" />

          {totalItems > 0 && (
            <button
              type="button"
              onClick={() => setBagOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white border border-[#d6e8e5] hover:border-[#5cbdb9] text-xs sm:text-sm font-semibold text-[#2f7572] transition-colors"
            >
              <ShoppingBag className="w-4 h-4" />
              <span>Bag ({totalItems})</span>
            </button>
          )}
        </div>
      </div>

      {/* Clean Classic 2-Column Product Details Layout */}
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 lg:gap-12 items-start">
          {/* Left Column: Clean Image Showcase */}
          <div className="lg:col-span-5 lg:sticky lg:top-20">
            <div
              onPointerDown={(e) => {
                productSwipeRef.current = { x: e.clientX, y: e.clientY };
              }}
              onPointerUp={(e) => {
                const start = productSwipeRef.current;
                productSwipeRef.current = null;
                if (!start || previewImages.length <= 1) return;
                const dx = e.clientX - start.x;
                const dy = e.clientY - start.y;
                if (Math.abs(dx) >= 35 && Math.abs(dx) > Math.abs(dy)) {
                  setProductImgIndex((i) =>
                    dx < 0
                      ? (i + 1) % previewImages.length
                      : (i - 1 + previewImages.length) % previewImages.length
                  );
                }
              }}
              onContextMenu={(e) => e.preventDefault()}
              className={`relative aspect-[4/3] sm:aspect-square rounded-xl border border-slate-200 overflow-hidden touch-pan-y select-none protected-media ${
                selectedProduct.categoryId === 'dsa-coding'
                  ? 'bg-white p-2.5 sm:p-3.5'
                  : 'bg-slate-50'
              }`}
            >
              <div
                className="flex h-full transition-transform duration-300 ease-out"
                style={{
                  transform: `translate3d(-${safeIdx * 100}%, 0, 0)`,
                }}
              >
                {previewImages.map((imgSrc, idx) => (
                  <div
                    key={idx}
                    className={`w-full h-full shrink-0 overflow-hidden ${
                      selectedProduct.categoryId === 'dsa-coding' ? 'rounded-lg bg-white' : ''
                    }`}
                  >
                    <img
                      src={imgSrc}
                      alt={`${selectedProduct.title} preview ${idx + 1}`}
                      draggable={false}
                      onDragStart={(e) => e.preventDefault()}
                      className="w-full h-full object-cover object-top pointer-events-none select-none"
                    />
                  </div>
                ))}
              </div>

              {/* Transparent shield prevents right-click Save As from targeting the underlying img */}
              <div
                aria-hidden="true"
                onContextMenu={(e) => e.preventDefault()}
                className="absolute inset-0 z-[5]"
              />

              {previewImages.length > 1 && (
                <>
                  <button
                    type="button"
                    onPointerDown={(e) => e.stopPropagation()}
                    onClick={() =>
                      setProductImgIndex(
                        (i) =>
                          (i - 1 + previewImages.length) % previewImages.length
                      )
                    }
                    aria-label="Previous image"
                    className="absolute left-3 top-1/2 -translate-y-1/2 z-10 w-8 h-8 rounded-full bg-white/95 border border-slate-200 text-slate-700 hover:text-slate-900 inline-flex items-center justify-center transition-colors"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onPointerDown={(e) => e.stopPropagation()}
                    onClick={() =>
                      setProductImgIndex((i) => (i + 1) % previewImages.length)
                    }
                    aria-label="Next image"
                    className="absolute right-3 top-1/2 -translate-y-1/2 z-10 w-8 h-8 rounded-full bg-white/95 border border-slate-200 text-slate-700 hover:text-slate-900 inline-flex items-center justify-center transition-colors"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </>
              )}
            </div>

            {previewImages.length > 1 && (
              <div className="grid grid-cols-4 gap-2.5 mt-3">
                {previewImages.map((imgSrc, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setProductImgIndex(idx)}
                    onContextMenu={(e) => e.preventDefault()}
                    className={`relative aspect-[4/3] rounded-lg overflow-hidden border transition-all protected-media ${
                      idx === safeIdx
                        ? 'border-slate-900 ring-1 ring-slate-900'
                        : 'border-slate-200 opacity-70 hover:opacity-100'
                    }`}
                  >
                    <ProtectedImage
                      src={imgSrc}
                      alt={`Thumbnail ${idx + 1}`}
                      className="w-full h-full object-cover object-top"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Right Column: Clean Editorial Info, Pricing & Spec Table */}
          <div className="lg:col-span-7 space-y-5">
            <div>
              <p className="text-xs font-medium text-slate-500">
                {productCat ? `${productCat.name} · ` : ''}
                {selectedProduct.format}
              </p>

              <h1 className="text-xl sm:text-2xl font-bold text-slate-900 leading-snug mt-1.5">
                {selectedProduct.title}
              </h1>

              <div className="mt-2 inline-flex items-center gap-1.5 text-xs text-slate-600">
                <span className="font-semibold text-slate-900">
                  {selectedProduct.rating}
                </span>
                <Star className="w-3.5 h-3.5 fill-[#2f7572] text-[#2f7572]" />
                <span className="text-slate-300">|</span>
                <span>{selectedProduct.reviews} reviews</span>
              </div>
            </div>

            {/* Clean Minimal Price Row */}
            <div className="py-4 border-y border-slate-200/80 space-y-1.5">
              <div className="flex items-baseline flex-wrap gap-2.5">
                <span className="text-2xl font-bold text-slate-900">
                  {isFreeItem ? 'Free' : `₹${selectedProduct.price}`}
                </span>
                {!isFreeItem &&
                  selectedProduct.originalPrice > selectedProduct.price && (
                    <>
                      <span className="text-sm text-slate-400 line-through">
                        ₹{selectedProduct.originalPrice}
                      </span>
                      {discountPct > 0 && (
                        <span className="text-sm font-semibold text-[#2f7572]">
                          ({discountPct}% off)
                        </span>
                      )}
                    </>
                  )}
              </div>

              {!isFreeItem ? (
                <p className="text-xs text-slate-600">
                  Get it for{' '}
                  <span className="font-semibold text-slate-900">
                    ₹{couponPrice}
                  </span>{' '}
                  with code{' '}
                  <span className="font-semibold text-[#2f7572]">FYVORA10</span>{' '}
                  · Instant digital download
                </p>
              ) : (
                <p className="text-xs text-slate-600">
                  Free student resource
                  {selectedProduct.hasZip && selectedProduct.zipSizeBytes
                    ? ` · Direct ZIP download (${formatBytes(selectedProduct.zipSizeBytes)})`
                    : ' · Direct download'}
                </p>
              )}
            </div>

            {/* Product Description */}
            <p className="text-sm text-slate-600 leading-relaxed pt-1">
              {selectedProduct.description}
            </p>

            {/* Portfolio Tech Stack */}
            {selectedProduct.techStack?.length > 0 && (
              <div className="pt-4 border-t border-slate-100">
                <p className="text-xs font-semibold text-slate-900 mb-2">
                  Technology Stack Used
                </p>
                <div className="flex flex-wrap gap-2">
                  {selectedProduct.techStack.map((tech) => (
                    <span
                      key={tech}
                      className="px-2.5 py-1 rounded-md border border-slate-200 bg-slate-50 text-xs font-medium text-slate-700"
                    >
                      {tech}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Notes Breakdown Table */}
            {selectedProduct.notesDetails && (
              <div className="pt-4 border-t border-slate-100">
                <p className="text-xs font-semibold text-slate-900 mb-2.5">
                  Notes Breakdown
                </p>
                <div className="rounded-lg border border-slate-200 bg-white overflow-hidden">
                  <table className="w-full text-center border-collapse text-xs sm:text-sm">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200">
                        <th
                          scope="col"
                          className="w-[38%] sm:w-[34%] px-3.5 py-2 text-[11px] font-semibold text-slate-600 border-r border-slate-200 align-middle"
                        >
                          In PDF Breakdown
                        </th>
                        <th
                          scope="col"
                          className="px-3.5 py-2 text-[11px] font-semibold text-slate-600 align-middle"
                        >
                          Notes Details
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      <tr>
                        <th
                          scope="row"
                          className="px-3.5 py-2.5 font-medium text-slate-500 bg-slate-50/50 border-r border-slate-200 align-middle"
                        >
                          Notes Volume
                        </th>
                        <td className="px-3.5 py-2.5 font-semibold text-slate-900 align-middle">
                          {selectedProduct.notesDetails.totalNotes}
                        </td>
                      </tr>
                      <tr>
                        <th
                          scope="row"
                          className="px-3.5 py-2.5 font-medium text-slate-500 bg-slate-50/50 border-r border-slate-200 align-middle"
                        >
                          Notes Category
                        </th>
                        <td className="px-3.5 py-2.5 text-slate-800 align-middle">
                          {selectedProduct.notesDetails.notesCategory}
                        </td>
                      </tr>
                      <tr>
                        <th
                          scope="row"
                          className="px-3.5 py-2.5 font-medium text-slate-500 bg-slate-50/50 border-r border-slate-200 align-middle"
                        >
                          Visuals & Code
                        </th>
                        <td className="px-3.5 py-2.5 text-slate-800 align-middle">
                          <span className="font-semibold text-[#2f7572]">
                            Included
                          </span>{' '}
                          —{' '}
                          {String(
                            selectedProduct.notesDetails.visualsIncluded || ''
                          ).replace(/^yes\s*[—–-]\s*/i, '')}
                        </td>
                      </tr>
                      <tr>
                        <th
                          scope="row"
                          className="px-3.5 py-2.5 font-medium text-slate-500 bg-slate-50/50 border-r border-slate-200 align-middle"
                        >
                          Topics Covered
                        </th>
                        <td className="px-3.5 py-2.5 text-slate-700 align-middle">
                          {selectedProduct.notesDetails.topicsCovered}
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Practice Questions Breakdown Table */}
            {selectedProduct.whatYouGet && (
              <div className="pt-4 border-t border-slate-100">
                <p className="text-xs font-semibold text-slate-900 mb-2.5">
                  What You Will Get
                </p>
                <div className="rounded-lg border border-slate-200 bg-white overflow-hidden">
                  <table className="w-full text-center border-collapse text-xs sm:text-sm">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200">
                        <th
                          scope="col"
                          className="w-[38%] sm:w-[34%] px-3.5 py-2 text-[11px] font-semibold text-slate-600 border-r border-slate-200 align-middle"
                        >
                          Included Feature
                        </th>
                        <th
                          scope="col"
                          className="px-3.5 py-2 text-[11px] font-semibold text-slate-600 align-middle"
                        >
                          Sheet Details
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      <tr>
                        <th
                          scope="row"
                          className="px-3.5 py-2.5 font-medium text-slate-500 bg-slate-50/50 border-r border-slate-200 align-middle"
                        >
                          Total Questions
                        </th>
                        <td className="px-3.5 py-2.5 font-semibold text-slate-900 align-middle">
                          {selectedProduct.whatYouGet.totalQuestions}
                        </td>
                      </tr>
                      <tr>
                        <th
                          scope="row"
                          className="px-3.5 py-2.5 font-medium text-slate-500 bg-slate-50/50 border-r border-slate-200 align-middle"
                        >
                          Question Category
                        </th>
                        <td className="px-3.5 py-2.5 text-slate-800 align-middle">
                          {selectedProduct.whatYouGet.questionCategory}
                        </td>
                      </tr>
                      <tr>
                        <th
                          scope="row"
                          className="px-3.5 py-2.5 font-medium text-slate-500 bg-slate-50/50 border-r border-slate-200 align-middle"
                        >
                          Solutions Status
                        </th>
                        <td className="px-3.5 py-2.5 text-slate-800 align-middle">
                          {(() => {
                            const solRaw = String(
                              selectedProduct.whatYouGet.solutionsAvailable || ''
                            );
                            const isAvailable = !/^no\b/i.test(solRaw);
                            const solDetail = solRaw.replace(
                              /^yes\s*[—–-]\s*/i,
                              ''
                            );
                            return (
                              <>
                                <span className="font-semibold text-[#2f7572]">
                                  {isAvailable ? 'Available' : 'Not Included'}
                                </span>
                                {solDetail ? ` — ${solDetail}` : ''}
                              </>
                            );
                          })()}
                        </td>
                      </tr>
                      {selectedProduct.whatYouGet.topicsCovered && (
                        <tr>
                          <th
                            scope="row"
                            className="px-3.5 py-2.5 font-medium text-slate-500 bg-slate-50/50 border-r border-slate-200 align-middle"
                          >
                            Inside This PDF
                          </th>
                          <td className="px-3.5 py-2.5 text-slate-700 align-middle">
                            {selectedProduct.whatYouGet.topicsCovered}
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Compact Details Row (when no breakdown table) */}
            {!selectedProduct.notesDetails && !selectedProduct.whatYouGet && (
              <div className="pt-4 border-t border-slate-100">
                <p className="text-xs font-semibold text-slate-900 mb-2.5">
                  Specifications
                </p>
                <div className="rounded-lg border border-slate-200 bg-white overflow-hidden">
                  <table className="w-full text-center border-collapse text-xs sm:text-sm">
                    <tbody className="divide-y divide-slate-200">
                      <tr>
                        <th
                          scope="row"
                          className="w-[38%] sm:w-[34%] px-3.5 py-2.5 font-medium text-slate-500 bg-slate-50/50 border-r border-slate-200 align-middle"
                        >
                          Format
                        </th>
                        <td className="px-3.5 py-2.5 text-slate-900 font-medium align-middle">
                          {selectedProduct.format}
                        </td>
                      </tr>
                      {productCat && (
                        <tr>
                          <th
                            scope="row"
                            className="px-3.5 py-2.5 font-medium text-slate-500 bg-slate-50/50 border-r border-slate-200 align-middle"
                          >
                            Section
                          </th>
                          <td className="px-3.5 py-2.5 text-slate-900 font-medium align-middle">
                            {productCat.name}
                          </td>
                        </tr>
                      )}
                      <tr>
                        <th
                          scope="row"
                          className="px-3.5 py-2.5 font-medium text-slate-500 bg-slate-50/50 border-r border-slate-200 align-middle"
                        >
                          Delivery
                        </th>
                        <td className="px-3.5 py-2.5 text-slate-900 font-medium align-middle">
                          Instant Digital Download
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Desktop Classic Oval Action Row */}
            <div className="hidden sm:flex flex-wrap items-center gap-3 pt-4 border-t border-slate-100">
              {isFreeItem ? (
                <button
                  type="button"
                  onClick={() => downloadFreeProduct(selectedProduct)}
                  className="px-7 py-2.5 rounded-full bg-[#2f7572] hover:bg-[#245e5b] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  <span>Download</span>
                </button>
              ) : isPurchased ? (
                <button
                  type="button"
                  onClick={() => downloadFreeProduct(selectedProduct)}
                  className="px-7 py-2.5 rounded-full bg-[#2f7572] hover:bg-[#245e5b] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  <span>Download ZIP</span>
                </button>
              ) : inBagItem ? (
                <>
                  <span className="px-6 py-2.5 rounded-full bg-[#ebf6f5] border border-[#cde4e1] text-[#2f7572] text-sm font-semibold inline-flex items-center justify-center gap-2">
                    <ShoppingBag className="w-4 h-4" />
                    <span>Added to bag</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => setBagOpen(true)}
                    className="px-5 py-2.5 rounded-full border border-[#cde4e1] hover:border-[#2f7572] bg-white text-[#2f7572] text-sm font-semibold transition-colors cursor-pointer"
                  >
                    View Cart
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => addToCart(selectedProduct)}
                  className="px-7 py-2.5 rounded-full bg-[#fbe3e8] hover:bg-[#f5d2db] border border-[#efc2ce] text-[#2f7572] text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <ShoppingBag className="w-4 h-4" />
                  <span>Add to Cart</span>
                </button>
              )}

              {selectedProduct.categoryId === 'personal-portfolio' &&
                selectedProduct.demoUrl && (
                <a
                  href={selectedProduct.demoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-5 py-2.5 rounded-full border border-[#cde4e1] hover:border-[#2f7572] bg-white text-[#2f7572] text-sm font-semibold inline-flex items-center gap-1.5 transition-colors"
                >
                  <span>Live Preview</span>
                  <ExternalLink className="w-4 h-4" />
                </a>
              )}

              <button
                type="button"
                onClick={() => toggleWishlist(selectedProduct)}
                aria-label={isSaved ? 'Remove from saved' : 'Save item'}
                className={`px-5 py-2.5 rounded-full border text-sm font-semibold inline-flex items-center gap-1.5 transition-colors ${
                  isSaved
                    ? 'border-rose-200 bg-rose-50/60 text-rose-600'
                    : 'border-[#d6e8e5] bg-white text-slate-700 hover:border-[#5cbdb9]'
                }`}
              >
                <Heart
                  className={`w-4 h-4 ${
                    isSaved ? 'fill-rose-500 text-rose-500' : ''
                  }`}
                />
                <span>{isSaved ? 'Saved' : 'Save'}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Classic Related Items Strip */}
        {relatedItems.length > 0 && (
          <div className="mt-12 pt-8 border-t border-slate-200/80">
            <h2 className="text-sm sm:text-base font-bold text-slate-900 mb-4">
              More in {productCat?.name || 'this section'}
            </h2>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
              {relatedItems.map((rel) => {
                const relFree = Number(rel.price) === 0;
                return (
                  <button
                    key={rel.id}
                    type="button"
                    onClick={() => openProductPage(rel)}
                    className="group text-left bg-white border border-slate-200 hover:border-slate-300 rounded-xl overflow-hidden flex flex-col transition-colors"
                  >
                    <div
                      className={`relative aspect-[4/3] w-full overflow-hidden ${
                        rel.categoryId === 'dsa-coding'
                          ? 'bg-white p-2'
                          : 'bg-slate-50'
                      }`}
                    >
                      <img
                        src={rel.image}
                        alt={rel.title}
                        className="w-full h-full object-cover object-top rounded-sm group-hover:scale-105 transition-transform duration-300"
                      />
                    </div>
                    <div className="p-3 flex-1 flex flex-col justify-between gap-1.5">
                      <div>
                        <h3 className="text-xs sm:text-sm font-semibold text-slate-900 line-clamp-1">
                          {rel.title}
                        </h3>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          {rel.format}
                        </p>
                      </div>
                      <p className="text-xs sm:text-sm font-bold text-slate-900">
                        {relFree ? 'Free' : `₹${rel.price}`}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Mobile Bottom Nav Action Bar */}
      <div className="sm:hidden fixed bottom-0 left-0 right-0 z-30 bg-white/95 backdrop-blur border-t border-[#e5eeee] px-3.5 py-2.5">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => toggleWishlist(selectedProduct)}
            aria-label={isSaved ? 'Remove from saved' : 'Save item'}
            className={`py-2.5 px-4 rounded-full border text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors shrink-0 ${
              isSaved
                ? 'border-rose-200 bg-rose-50/60 text-rose-600'
                : 'border-[#d6e8e5] bg-white text-slate-700'
            }`}
          >
            <Heart
              className={`w-3.5 h-3.5 ${
                isSaved ? 'fill-rose-500 text-rose-500' : ''
              }`}
            />
            <span>{isSaved ? 'Saved' : 'Save'}</span>
          </button>

          {selectedProduct.categoryId === 'personal-portfolio' &&
            selectedProduct.demoUrl && (
            <a
              href={selectedProduct.demoUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="py-2.5 px-3.5 rounded-full border border-[#cde4e1] bg-white text-[#2f7572] text-xs font-semibold inline-flex items-center justify-center gap-1 transition-colors shrink-0"
            >
              <span>Preview</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          )}

          {isFreeItem ? (
            <button
              type="button"
              onClick={() => downloadFreeProduct(selectedProduct)}
              className="flex-1 py-2.5 px-4 rounded-full bg-[#2f7572] hover:bg-[#245e5b] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download</span>
            </button>
          ) : isPurchased ? (
            <button
              type="button"
              onClick={() => downloadFreeProduct(selectedProduct)}
              className="flex-1 py-2.5 px-4 rounded-full bg-[#2f7572] hover:bg-[#245e5b] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download ZIP</span>
            </button>
          ) : inBagItem ? (
            <>
              <span className="flex-1 py-2.5 px-4 rounded-full bg-[#ebf6f5] border border-[#cde4e1] text-[#2f7572] text-xs font-semibold inline-flex items-center justify-center gap-1.5">
                <ShoppingBag className="w-3.5 h-3.5" />
                <span>Added to bag</span>
              </span>
              <button
                type="button"
                onClick={() => setBagOpen(true)}
                className="py-2.5 px-4 rounded-full border border-[#cde4e1] bg-white text-[#2f7572] text-xs font-semibold transition-colors shrink-0 cursor-pointer"
              >
                View Cart
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => addToCart(selectedProduct)}
              className="flex-1 py-2.5 px-4 rounded-full bg-[#fbe3e8] hover:bg-[#f5d2db] border border-[#efc2ce] text-[#2f7572] text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <ShoppingBag className="w-3.5 h-3.5" />
              <span>Add to Cart</span>
            </button>
          )}
        </div>
      </div>
    </main>
  );
}
