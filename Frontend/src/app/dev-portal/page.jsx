'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { ShieldAlert } from 'lucide-react';
import BackButton from '@/components/common/BackButton';
import DevPortalView from '@/components/dev/DevPortalView';
import { useFyvora } from '@/context/FyvoraContext';
import { apiRequest } from '@/lib/apiClient';

export default function DevPortalPage() {
  const {
    currentUser,
    previousPath,
    goBack,
    openLoginPage,
    refreshStoreProducts,
    showToast,
  } = useFyvora();

  const [devProducts, setDevProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const backLabel = previousPath && previousPath !== '/' ? 'Back' : 'Back to Home';

  const loadDevProducts = useCallback(async () => {
    if (!currentUser?.isDeveloper) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const res = await apiRequest('/products/dev/all');
      setDevProducts(Array.isArray(res?.data?.products) ? res.data.products : []);
    } catch (err) {
      showToast?.(err?.message || 'Could not load developer catalog.');
    } finally {
      setLoading(false);
    }
  }, [currentUser?.isDeveloper, showToast]);

  useEffect(() => {
    loadDevProducts();
  }, [loadDevProducts]);

  if (!currentUser) {
    return (
      <main className="flex-1 py-12 px-4 bg-[#f7faf9] flex items-center justify-center">
        <div className="max-w-md w-full bg-white border border-[#dceae8] rounded-xl p-6 sm:p-8 text-center space-y-4 shadow-sm">
          <h1 className="text-lg font-bold text-slate-900">Sign In Required</h1>
          <p className="text-sm text-slate-500">
            Log in with an authorized developer account to access Dev Mode.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <BackButton onClick={() => goBack('/')} label={backLabel} variant="box" />
            <button
              type="button"
              onClick={() => openLoginPage('login', '/dev-portal')}
              className="px-5 py-2 rounded-lg bg-[#2f7572] hover:bg-[#245e5b] text-white text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
            >
              Go to Login
            </button>
          </div>
        </div>
      </main>
    );
  }

  if (!currentUser.isDeveloper) {
    return (
      <main className="flex-1 py-12 px-4 bg-[#f7faf9] flex items-center justify-center">
        <div className="max-w-md w-full bg-white border border-[#ebd2d6] rounded-xl p-6 sm:p-8 text-center space-y-4 shadow-sm">
          <div className="mx-auto w-11 h-11 rounded-full bg-rose-50 border border-rose-200 text-rose-600 flex items-center justify-center">
            <ShieldAlert className="w-5 h-5" />
          </div>
          <h1 className="text-lg font-bold text-slate-900">Access Restricted</h1>
          <p className="text-sm text-slate-500">
            Developer Portal access is restricted to authorized administrators only.
          </p>
          <div className="pt-2">
            <BackButton onClick={() => goBack('/')} label="Back to Home" variant="box" />
          </div>
        </div>
      </main>
    );
  }

  return (
    <DevPortalView
      products={devProducts}
      loading={loading}
      onReload={loadDevProducts}
      onRefreshStoreProducts={refreshStoreProducts}
      goBack={() => goBack('/')}
      backLabel={backLabel}
      showToast={showToast}
    />
  );
}
