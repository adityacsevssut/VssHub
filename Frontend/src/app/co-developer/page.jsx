'use client';

import React from 'react';
import { UserCheck } from 'lucide-react';
import CoDeveloperPortalView from '@/components/coDeveloper/CoDeveloperPortalView';
import { useFyvora } from '@/context/FyvoraContext';

export default function CoDeveloperPage() {
  const { currentUser, openLoginPage, showToast, handleLogout, goHome } = useFyvora();

  if (!currentUser) {
    return (
      <main className="flex-1 bg-[#f7faf9] flex items-center justify-center px-4 py-20">
        <div className="max-w-md w-full rounded-2xl border border-[#dceae8] bg-white p-8 text-center space-y-4 shadow-sm">
          <div className="w-12 h-12 rounded-2xl bg-[#ebf6f5] border border-[#cde4e1] text-[#2f7572] flex items-center justify-center mx-auto">
            <UserCheck className="w-6 h-6" />
          </div>
          <h1 className="text-xl font-bold text-slate-900">
            Co-Developer Portal
          </h1>
          <p className="text-sm text-slate-500">
            Sign in with the Co-Developer email and password provided by the Fyvora developer.
          </p>
          <button
            type="button"
            onClick={() => openLoginPage('login', '/co-developer')}
            className="w-full py-2.5 px-4 rounded-lg bg-[#2f7572] hover:bg-[#245e5b] text-white text-sm font-semibold cursor-pointer"
          >
            Sign In
          </button>
        </div>
      </main>
    );
  }

  if (currentUser.role !== 'co_developer') {
    return (
      <main className="flex-1 bg-[#f7faf9] flex items-center justify-center px-4 py-20">
        <div className="max-w-md w-full rounded-2xl border border-rose-200 bg-white p-8 text-center space-y-3 shadow-sm">
          <h1 className="text-lg font-bold text-slate-900">Access Denied</h1>
          <p className="text-sm text-slate-500">
            This portal is restricted to authorized Fyvora Co-Developers.
          </p>
        </div>
      </main>
    );
  }

  return (
    <CoDeveloperPortalView
      currentUser={currentUser}
      showToast={showToast}
      onLogout={handleLogout}
      goBack={goHome}
    />
  );
}
