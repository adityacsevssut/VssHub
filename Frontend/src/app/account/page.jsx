'use client';

import React from 'react';
import ManageAccountView from '@/components/account/ManageAccountView';
import BackButton from '@/components/common/BackButton';
import { useFyvora } from '@/context/FyvoraContext';

export default function AccountPage() {
  const {
    currentUser,
    studentForm,
    setStudentForm,
    freelancerForm,
    setFreelancerForm,
    domainSelectOpen,
    setDomainSelectOpen,
    specialistSelectOpen,
    setSpecialistSelectOpen,
    domainSelectRef,
    specialistSelectRef,
    handleSaveStudentInfo,
    studentSaving,
    handleRegisterFreelancer,
    freelancerSaving,
    handleUploadFreelancerAvatar,
    handleRemoveFreelancerAvatar,
    handleUploadFreelancerThumbnail,
    handleRemoveFreelancerThumbnail,
    handleUploadStudentId,
    handleRemoveStudentId,
    handleLogout,
    openSetPasswordModal,
    activeProjectsCount,
    handleDeleteAccount,
    accountDeleting,
    showToast,
    previousPath,
    goBack,
    openLoginPage,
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
            Log in or create a Fyvora account to manage your student details and freelancer profile.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <BackButton onClick={() => goBack('/')} label={backLabel} variant="box" />
            <button
              type="button"
              onClick={() => openLoginPage('login')}
              className="px-5 py-2 rounded-lg bg-[#2f7572] hover:bg-[#245e5b] text-white text-xs sm:text-sm font-semibold transition-colors"
            >
              Sign In
            </button>
          </div>
        </div>
      </main>
    );
  }

  return (
    <ManageAccountView
      currentUser={currentUser}
      studentForm={studentForm}
      setStudentForm={setStudentForm}
      freelancerForm={freelancerForm}
      setFreelancerForm={setFreelancerForm}
      domainSelectOpen={domainSelectOpen}
      setDomainSelectOpen={setDomainSelectOpen}
      specialistSelectOpen={specialistSelectOpen}
      setSpecialistSelectOpen={setSpecialistSelectOpen}
      domainSelectRef={domainSelectRef}
      specialistSelectRef={specialistSelectRef}
      handleSaveStudentInfo={handleSaveStudentInfo}
      studentSaving={studentSaving}
      handleRegisterFreelancer={handleRegisterFreelancer}
      freelancerSaving={freelancerSaving}
      onUploadFreelancerAvatar={handleUploadFreelancerAvatar}
      onRemoveFreelancerAvatar={handleRemoveFreelancerAvatar}
      onUploadFreelancerThumbnail={handleUploadFreelancerThumbnail}
      onRemoveFreelancerThumbnail={handleRemoveFreelancerThumbnail}
      onUploadStudentId={handleUploadStudentId}
      onRemoveStudentId={handleRemoveStudentId}
      handleLogout={handleLogout}
      openSetPasswordModal={openSetPasswordModal}
      activeProjectsCount={activeProjectsCount}
      onDeleteAccount={handleDeleteAccount}
      accountDeleting={accountDeleting}
      showToast={showToast}
      goHome={() => goBack('/')}
      backLabel={backLabel}
    />
  );
}
