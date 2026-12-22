'use client';

import React from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Lock,
  Package,
  ShoppingBag,
  Trash2,
  X,
} from 'lucide-react';

export default function ShoppingBagDrawer({
  bagOpen,
  setBagOpen,
  cart,
  totalItems,
  subtotal,
  discount,
  grandTotal,
  promoInput,
  setPromoInput,
  promoApplied,
  checkoutOrder,
  setCheckoutOrder,
  currentUser,
  updateCartQty,
  removeFromCart,
  handleApplyPromo,
  handleCheckout,
  openMyProductPage,
  goHome,
  openManageAccountPage,
}) {
  if (!bagOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        onClick={() => setBagOpen(false)}
        className="fixed inset-0 bg-slate-900/30 backdrop-blur-[1px]"
      />
      <div className="relative w-full max-w-md bg-white h-full shadow-xl flex flex-col z-10">
        <div className="px-5 py-4 border-b border-[#e5eeee] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShoppingBag className="w-5 h-5 text-[#2f7572]" />
            <h2 className="text-base font-bold text-[#2f7572]">
              Your Campus Bag ({totalItems})
            </h2>
          </div>
          <button
            onClick={() => setBagOpen(false)}
            className="p-1.5 rounded-full hover:bg-[#ebf6f5] text-slate-600"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {checkoutOrder ? (
            <div className="py-8 px-5 bg-[#ebf6f5]/75 rounded-2xl border border-[#cde4e1] text-center space-y-4">
              <CheckCircle2 className="w-12 h-12 text-[#2f7572] mx-auto" />
              <div className="space-y-1.5">
                <h3 className="text-lg font-bold text-[#2f7572]">
                  Payment Verified &amp; Order Confirmed!
                </h3>
                <p className="text-xs text-slate-600">
                  Order ID:{' '}
                  <span className="font-bold text-slate-900">
                    {checkoutOrder.id}
                  </span>{' '}
                  · Paid: ₹{checkoutOrder.total} ({checkoutOrder.count}{' '}
                  {checkoutOrder.count === 1 ? 'file' : 'files'})
                </p>
              </div>

              <div className="rounded-xl bg-white border border-[#dceae8] px-4 py-3.5 text-center">
                <p className="text-xs sm:text-sm font-medium text-slate-700 leading-relaxed">
                  Check <span className="font-bold text-[#2f7572]">My Product</span> section to download the files.
                </p>
              </div>

              <div className="flex flex-col gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => openMyProductPage?.()}
                  className="w-full py-2.5 px-5 rounded-full bg-[#2f7572] hover:bg-[#245e5b] text-white text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 shadow-sm transition-colors cursor-pointer"
                >
                  <Package className="w-4 h-4" />
                  <span>Go to My Product</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setCheckoutOrder(null);
                    setBagOpen(false);
                  }}
                  className="w-full py-2.5 px-5 rounded-full bg-[#fbe3e8] hover:bg-[#f6d3db] text-[#2f7572] text-xs font-semibold transition-colors cursor-pointer"
                >
                  Continue Browsing
                </button>
              </div>
            </div>
          ) : cart.length === 0 ? (
            <div className="text-center py-14">
              <ShoppingBag className="w-10 h-10 text-[#5cbdb9]/60 mx-auto mb-3" />
              <p className="text-sm font-semibold text-slate-800">
                Your bag is empty
              </p>
              <p className="text-xs text-slate-500 mt-1">
                Explore coding kits, portfolios, resumes, and PPT templates.
              </p>
              <button
                onClick={() => {
                  setBagOpen(false);
                  goHome('services-section');
                }}
                className="mt-5 px-5 py-2.5 rounded-full bg-[#fbe3e8] text-[#2f7572] text-xs font-semibold"
              >
                Browse Templates
              </button>
            </div>
          ) : (
            cart.map((item) => (
              <div
                key={item.id}
                className="flex gap-3.5 pb-4 border-b border-[#eef5f4]"
              >
                <img
                  src={item.image}
                  alt={item.title}
                  className="w-16 h-16 rounded-lg object-cover border border-[#e5eeee] shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <h4 className="text-sm font-semibold text-slate-900 leading-snug line-clamp-2">
                    {item.title}
                  </h4>
                  <p className="text-xs text-slate-500 mt-0.5">{item.format}</p>
                  <div className="mt-2 flex items-center justify-between">
                    <span className="text-sm font-bold text-[#2f7572]">
                      {Number(item.price) === 0 ? 'Free' : `₹${item.price * item.qty}`}
                    </span>
                    <div className="flex items-center gap-2">
                      <span className="px-2.5 py-0.5 rounded-full border border-[#dceae8] bg-[#fafdfd] text-[11px] font-semibold text-[#2f7572]">
                        Qty: 1
                      </span>
                      <button
                        type="button"
                        onClick={() => removeFromCart(item.id)}
                        className="p-1 text-slate-400 hover:text-rose-500 transition-colors cursor-pointer"
                        aria-label="Remove item"
                        title="Remove from bag"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {cart.length > 0 && !checkoutOrder && (
          <div className="p-5 border-t border-[#e5eeee] bg-[#fafdfd] space-y-4">
            <form onSubmit={handleApplyPromo} className="flex gap-2">
              <input
                type="text"
                value={promoInput}
                onChange={(e) => setPromoInput(e.target.value)}
                placeholder="Promo code (try FYVORA10)"
                className="flex-1 px-3.5 py-2 rounded-full border border-[#dceae8] bg-white text-xs focus:outline-none focus:border-[#5cbdb9]"
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-full bg-[#ebf6f5] border border-[#cde4e1] text-[#2f7572] text-xs font-semibold hover:bg-[#dcefed]"
              >
                Apply
              </button>
            </form>

            <div className="space-y-1.5 text-xs">
              <div className="flex justify-between text-slate-600">
                <span>Subtotal</span>
                <span>₹{subtotal}</span>
              </div>
              {promoApplied && (
                <div className="flex justify-between text-[#2f7572] font-medium">
                  <span>FYVORA10 Discount (10%)</span>
                  <span>-₹{discount}</span>
                </div>
              )}
              <div className="flex justify-between text-sm font-bold text-slate-900 pt-2 border-t border-[#e5eeee]">
                <span>Total</span>
                <span className="text-[#2f7572]">₹{grandTotal}</span>
              </div>
            </div>

            {!currentUser?.studentCompleted && (
              <div className="px-3.5 py-2.5 rounded-xl border border-[#cde4e1] bg-[#ebf6f5] text-xs text-[#2f7572] flex items-center justify-between gap-2">
                <span>Complete Student basic details before purchasing.</span>
                <button
                  type="button"
                  onClick={() => {
                    setBagOpen(false);
                    openManageAccountPage();
                  }}
                  className="font-semibold underline shrink-0"
                >
                  Complete
                </button>
              </div>
            )}

            <div className="rounded-xl border border-[#dceae8] bg-white px-3.5 py-2.5 flex items-center justify-between gap-2.5">
              <div className="flex items-center gap-2 min-w-0">
                <Lock className="w-3.5 h-3.5 text-[#2f7572] shrink-0" />
                <span className="text-[11px] text-slate-600 leading-snug">
                  ZIP files unlock in My Product right after successful payment.
                </span>
              </div>
              <span className="fyvora-lock-shine px-2.5 py-0.5 rounded-full bg-[#ebf6f5] border border-[#b9dcd8] text-[10px] font-semibold text-[#2f7572] shrink-0">
                Locked
              </span>
            </div>

            <button
              onClick={handleCheckout}
              className="w-full py-3 rounded-full bg-[#fbe3e8] hover:bg-[#f6d3db] text-[#2f7572] text-sm font-semibold transition-colors cursor-pointer"
            >
              Checkout Now • ₹{grandTotal}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
