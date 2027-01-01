'use client';

import React from 'react';
import MyProjectsView from '@/components/account/MyProjectsView';
import BackButton from '@/components/common/BackButton';
import { useFyvora } from '@/context/FyvoraContext';

export default function MyProjectsPage() {
  const {
    currentUser,
    isFreelancerAccount,
    myProjects,
    deliveredProjects,
    myRatingsByProject,
    myRatingsByFreelancer,
    submitFreelancerRating,
    downloadProjectZip,
    terminateProjectChat,
    previousPath,
    goBack,
    goHome,
    openLoginPage,
    showToast,
  } = useFyvora();

  const backLabel = previousPath && previousPath !== '/' ? 'Back' : 'Back to Home';

  if (!currentUser) {
    return (
      <main className="flex-1 py-12 px-4 bg-[#f7faf9] flex items-center justify-center">
        <div className="max-w-md w-full bg-white border border-[#dceae8] rounded-xl p-6 sm:p-8 text-center space-y-4 shadow-sm">
          <h1 className="text-lg font-bold text-slate-900">Sign In Required</h1>
          <p className="text-sm text-slate-500">
            Log in to your Fyvora account to view My Projects and download deliverables.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <BackButton
              onClick={() => goBack('/')}
              label={backLabel}
              variant="box"
            />
            <button
              type="button"
              onClick={() => openLoginPage('login', '/my-projects')}
              className="px-5 py-2 rounded-lg bg-[#2f7572] hover:bg-[#245e5b] text-white text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
            >
              Go to Login
            </button>
          </div>
        </div>
      </main>
    );
  }

  return (
    <MyProjectsView
      isFreelancerView={isFreelancerAccount}
      myProjects={isFreelancerAccount ? deliveredProjects : myProjects}
      myRatingsByProject={myRatingsByProject}
      myRatingsByFreelancer={myRatingsByFreelancer}
      onSubmitFreelancerRating={isFreelancerAccount ? undefined : submitFreelancerRating}
      onDownloadProjectZip={downloadProjectZip}
      onTerminateChat={terminateProjectChat}
      backLabel={backLabel}
      goBack={() => goBack('/')}
      goHome={goHome}
      showToast={showToast}
    />
  );
}
