'use client';

import React from 'react';
import { ShoppingBag } from 'lucide-react';

export default function FloatingCartButton({
  isCategoryRoute,
  floatingCartRef,
  cartPos,
  isDraggingCart,
  totalItems,
  onPointerDown,
  onClick,
}) {
  return (
    <button
      ref={floatingCartRef}
      type="button"
      onPointerDown={onPointerDown}
      onClick={onClick}
      aria-label="Open Cart (drag to move)"
      title="Drag to move or tap to open Cart"
      style={cartPos ? { left: `${cartPos.x}px`, top: `${cartPos.y}px` } : undefined}
      className={`${
        isCategoryRoute ? '' : 'md:hidden'
      } fixed z-30 touch-none select-none cursor-grab active:cursor-grabbing inline-flex items-center gap-2 px-3.5 py-2 rounded-full border bg-white/95 backdrop-blur-md transition-transform duration-150 text-sm font-medium text-slate-800 ${
        cartPos ? '' : 'bottom-[92px] sm:bottom-[104px] right-4'
      } ${
        isDraggingCart
          ? 'scale-105 border-[#2f7572] shadow-[0_18px_38px_-10px_rgba(47,117,114,0.5)]'
          : 'border-[#dceae8] hover:border-[#5cbdb9] shadow-[0_10px_28px_-10px_rgba(47,117,114,0.38)]'
      }`}
    >
      <ShoppingBag className="w-4 h-4 text-[#2f7572] pointer-events-none" />
      <span className="min-w-[22px] h-[22px] px-1.5 rounded-full bg-[#fbe3e8] text-[#2f7572] text-xs font-semibold inline-flex items-center justify-center pointer-events-none">
        {totalItems}
      </span>
    </button>
  );
}
