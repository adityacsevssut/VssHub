'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { ShieldAlert, Store } from 'lucide-react';
import BackButton from '@/components/common/BackButton';
import DevPortalView from '@/components/dev/DevPortalView';
import { useFyvora } from '@/context/FyvoraContext';
import { apiRequest } from '@/lib/apiClient';

export default function ManagerPage() {
  const {
    currentUser,
    previousPath,
    goBack,
    openLoginPage,
    refreshStoreProducts,
    showToast,
  } = useFyvora();

  const [managerProducts, setManagerProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const backLabel = previousPath && previousPath !== '/' ? 'Back' : 'Back to Home';

  const loadManagerProducts = useCallback(async () => {
    if (currentUser?.role !== 'manager') {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const res = await apiRequest('/products/manager/all');
      setManagerProducts(
        Array.isArray(res?.data?.products) ? res.data.products : []
      );
    } catch (err) {
      showToast?.(err?.message || 'Could not load store catalog.');
    } finally {
      setLoading(false);
    }
  }, [currentUser?.role, showToast]);

  useEffect(() => {
    loadManagerProducts();
  }, [loadManagerProducts]);

  if (!currentUser) {
    return (
      <main className="flex-1 bg-[#f7faf9] flex items-center justify-center px-4 py-20">
        <div className="max-w-md w-full rounded-2xl border border-[#dceae8] bg-white p-8 text-center space-y-4 shadow-sm">
          <div className="w-12 h-12 rounded-2xl bg-[#ebf6f5] border border-[#cde4e1] text-[#2f7572] flex items-center justify-center mx-auto">
            <Store className="w-6 h-6" />
          </div>
          <h1 className="text-xl font-bold text-slate-900">
            Store Manager Portal
          </h1>
          <p className="text-sm text-slate-500">
            Sign in with the Store Manager email and password provided by your Co-Developer.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <BackButton onClick={() => goBack('/')} label={backLabel} variant="box" />
            <button
              type="button"
              onClick={() => openLoginPage('login', '/manager')}
              className="px-5 py-2.5 rounded-lg bg-[#2f7572] hover:bg-[#245e5b] text-white text-sm font-semibold cursor-pointer"
            >
              Sign In
            </button>
          </div>
        </div>
      </main>
    );
  }

  if (currentUser.role !== 'manager') {
    return (
      <main className="flex-1 bg-[#f7faf9] flex items-center justify-center px-4 py-20">
        <div className="max-w-md w-full rounded-2xl border border-rose-200 bg-white p-8 text-center space-y-3 shadow-sm">
          <div className="mx-auto w-11 h-11 rounded-full bg-rose-50 border border-rose-200 text-rose-600 flex items-center justify-center">
            <ShieldAlert className="w-5 h-5" />
          </div>
          <h1 className="text-lg font-bold text-slate-900">Access Restricted</h1>
          <p className="text-sm text-slate-500">
            This portal is restricted to Store Managers created by a Co-Developer.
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
      products={managerProducts}
      loading={loading}
      onReload={loadManagerProducts}
      onRefreshStoreProducts={refreshStoreProducts}
      goBack={() => goBack('/')}
      backLabel={backLabel}
      showToast={showToast}
      portalMode="manager"
      apiBasePath="/products/manager"
      currentUserName={currentUser.name}
    />
  );
}
