'use client';

import React from 'react';
import FreelancersChatView from '@/components/account/FreelancersChatView';
import BackButton from '@/components/common/BackButton';
import { useFyvora } from '@/context/FyvoraContext';

export default function FreelancersChatPage() {
  const {
    currentUser,
    isFreelancerAccount,
    visibleFreelancerRequests,
    previousPath,
    goBack,
    openLoginPage,
    acceptFreelancerRequest,
    updateFreelancerRequest,
    completeNextRequestPhase,
    payRequestAdvance,
    payRequestFinal,
    showToast,
  } = useFyvora();

  const backLabel = previousPath && previousPath !== '/' ? 'Back' : 'Back to Home';

  if (!currentUser) {
    return (
      <main className="flex-1 py-12 px-4 bg-[#f7faf9] flex items-center justify-center">
        <div className="max-w-md w-full bg-white border border-[#dceae8] rounded-xl p-6 sm:p-8 text-center space-y-4 shadow-sm">
          <h1 className="text-lg font-bold text-slate-900">
            Sign In Required
          </h1>
          <p className="text-sm text-slate-500">
            Log in or create a Fyvora account to track your project requests, milestones, and deliverables.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <BackButton
              onClick={() => goBack('/')}
              label={backLabel}
              variant="box"
            />
            <button
              type="button"
              onClick={() => openLoginPage('login')}
              className="px-5 py-2 rounded-lg bg-[#2f7572] hover:bg-[#245e5b] text-white text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
            >
              Sign In
            </button>
          </div>
        </div>
      </main>
    );
  }

  return (
    <FreelancersChatView
      isFreelancerView={isFreelancerAccount}
      freelancerRequests={visibleFreelancerRequests}
      goBackHome={() => goBack('/')}
      backLabel={backLabel}
      acceptFreelancerRequest={acceptFreelancerRequest}
      updateFreelancerRequest={updateFreelancerRequest}
      completeNextRequestPhase={completeNextRequestPhase}
      payRequestAdvance={payRequestAdvance}
      payRequestFinal={payRequestFinal}
      showToast={showToast}
    />
  );
}
