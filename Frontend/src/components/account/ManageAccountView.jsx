'use client';

import React, { useRef, useState } from 'react';
import {
  AlertCircle,
  Camera,
  Check,
  CheckCircle2,
  ChevronDown,
  ExternalLink,
  Lock,
  LogOut,
  Trash2,
  Upload,
  User,
  X,
} from 'lucide-react';
import BackButton from '@/components/common/BackButton';
import {
  BRANCH_OPTIONS,
  FREELANCER_DOMAIN_OPTIONS,
  FREELANCER_RESPONSE_OPTIONS,
  FREELANCER_STATUS_OPTIONS,
  YEAR_OPTIONS,
} from '@/data/categories';
import {
  getFreelancerDomainOption,
  resizeProfileImageFile,
  resolveFreelancerPortrait,
} from '@/utils/freelancer';

export default function ManageAccountView({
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
  handleRegisterFreelancer,
  handleLogout,
  openSetPasswordModal,
  showToast,
  goHome,
  backLabel = 'Back to Home',
}) {
  const photoInputRef = useRef(null);
  const [photoUploading, setPhotoUploading] = useState(false);

  const fieldLabelClass = 'block text-[13px] font-semibold text-slate-700 mb-1.5';
  const inputBoxClass =
    'w-full px-3.5 py-2.5 rounded-lg border border-[#cfe2df] bg-white text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#2f7572] focus:ring-2 focus:ring-[#2f7572]/10 transition-all';
  const selectBoxClass =
    'w-full appearance-none px-3.5 py-2.5 pr-9 rounded-lg border border-[#cfe2df] bg-white text-sm text-slate-900 focus:outline-none focus:border-[#2f7572] focus:ring-2 focus:ring-[#2f7572]/10 transition-all cursor-pointer';

  const activeDomainOption = getFreelancerDomainOption(freelancerForm.domain);
  const hasCustomPhoto =
    Boolean(freelancerForm.avatar) &&
    !String(freelancerForm.avatar).startsWith('/images/freelancers/');
  const previewPortraitUrl = resolveFreelancerPortrait({
    id: currentUser?.freelancerProfile?.id,
    domain: freelancerForm.domain || currentUser?.freelancerProfile?.domain,
    avatar: freelancerForm.avatar,
  });

  const handlePhotoUploadChange = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setPhotoUploading(true);
    try {
      const dataUrl = await resizeProfileImageFile(file);
      setFreelancerForm((p) => ({ ...p, avatar: dataUrl }));
      showToast?.(
        currentUser?.role === 'freelancer'
          ? 'Profile picture updated — click Update Freelancer Profile to save'
          : 'Profile picture added'
      );
    } catch (err) {
      showToast?.(err?.message || 'Could not upload profile picture');
    } finally {
      setPhotoUploading(false);
    }
  };
  const selectedSpecialists = activeDomainOption
    ? freelancerForm.customCoreSkills.filter((skill) =>
        activeDomainOption.specialists.includes(skill)
      )
    : [];

  const toggleSpecialistOption = (skillLabel) => {
    setFreelancerForm((p) => {
      const exists = p.customCoreSkills.includes(skillLabel);
      const nextSpecialists = exists
        ? p.customCoreSkills.filter((item) => item !== skillLabel)
        : [...p.customCoreSkills, skillLabel];
      return {
        ...p,
        customCoreSkills: nextSpecialists,
        specialistIn: nextSpecialists.join(', '),
      };
    });
  };

  return (
    <main className="flex-1 py-8 sm:py-12 px-4 bg-[#f7faf9]">
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Top Navigation & Account Status Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <BackButton onClick={() => goHome()} label={backLabel} variant="box" />

          <div className="flex flex-wrap items-center gap-2.5">
            <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-[#cfe2df] bg-white text-xs font-semibold text-[#2f7572]">
              <span className="w-2 h-2 rounded-full bg-[#5cbdb9]" />
              Account Type :{' '}
              {currentUser.role === 'freelancer' ? 'Freelancer' : 'Student'}
            </span>

            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border border-[#f2cfd7] bg-[#fffafb] hover:bg-[#fbe3e8]/60 hover:border-[#df9aa9] text-xs font-semibold text-[#9f2d46] shadow-sm transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" />
              Log Out
            </button>
          </div>
        </div>

        {/* Classic Account Summary Card */}
        <div className="bg-white border border-[#dceae8] rounded-xl p-5 sm:p-6 shadow-[0_1px_2px_rgba(15,23,42,0.04)] flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-12 h-12 rounded-full bg-[#ebf6f5] border border-[#cde4e1] text-[#2f7572] flex items-center justify-center shrink-0">
              <User className="w-5 h-5" strokeWidth={1.75} />
            </div>
            <div className="min-w-0">
              <h1 className="text-lg sm:text-xl font-bold text-slate-900 break-words">
                {currentUser.name}
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 truncate">
                {currentUser.email}
              </p>
            </div>
          </div>
          <div className="text-xs font-medium">
            {currentUser.studentCompleted ? (
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#ebf6f5] border border-[#cfe2df] text-[#2f7572] font-semibold">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#2f7572]" />
                Student Details Saved · Store & Chat Active
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#fdf2f4] border border-[#f3d4dc] text-[#8d2940] font-semibold">
                <AlertCircle className="w-3.5 h-3.5" />
                Save Student Details Below to Unlock Store
              </span>
            )}
          </div>
        </div>

        {/* SECTION 1: BASIC STUDENT INFORMATION */}
        <section className="bg-white border border-[#dceae8] rounded-xl p-6 sm:p-8 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-[#edf3f2]">
            <div>
              <h2 className="text-lg sm:text-xl font-bold text-slate-900">
                Basic Student Information
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 mt-1">
                Needed once before purchasing from Fyvora Store or registering as a freelancer.
              </p>
            </div>
            {currentUser.studentCompleted && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-[#ebf6f5] border border-[#cde4e1] text-xs font-semibold text-[#2f7572]">
                <Check className="w-3.5 h-3.5" />
                Completed
              </span>
            )}
          </div>

          <form onSubmit={handleSaveStudentInfo} className="mt-6 space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <label className={fieldLabelClass}>
                  Full Name <span className="text-[#2f7572]">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={studentForm.name}
                  onChange={(e) =>
                    setStudentForm((p) => ({ ...p, name: e.target.value }))
                  }
                  placeholder="Your full name"
                  className={inputBoxClass}
                />
              </div>
              <div>
                <label className={fieldLabelClass}>
                  College Name <span className="text-[#2f7572]">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={studentForm.college}
                  onChange={(e) =>
                    setStudentForm((p) => ({ ...p, college: e.target.value }))
                  }
                  placeholder="e.g. VSSUT, NIT RKL"
                  className={inputBoxClass}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <label className={fieldLabelClass}>
                  Branch <span className="text-[#2f7572]">*</span>
                </label>
                <div className="relative">
                  <select
                    value={studentForm.branch}
                    onChange={(e) =>
                      setStudentForm((p) => ({ ...p, branch: e.target.value }))
                    }
                    className={selectBoxClass}
                  >
                    {BRANCH_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="w-4 h-4 text-slate-400 pointer-events-none absolute right-3 top-1/2 -translate-y-1/2" />
                </div>
              </div>
              <div>
                <label className={fieldLabelClass}>
                  Academic Year <span className="text-[#2f7572]">*</span>
                </label>
                <div className="relative">
                  <select
                    value={studentForm.year}
                    onChange={(e) =>
                      setStudentForm((p) => ({ ...p, year: e.target.value }))
                    }
                    className={selectBoxClass}
                  >
                    {YEAR_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="w-4 h-4 text-slate-400 pointer-events-none absolute right-3 top-1/2 -translate-y-1/2" />
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-[#edf3f2] flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs text-slate-500">
                You can purchase templates and message freelancers immediately after saving.
              </p>
              <button
                type="submit"
                className="px-5 py-2.5 rounded-lg bg-[#2f7572] hover:bg-[#245e5b] text-white text-sm font-semibold shadow-sm transition-colors"
              >
                {currentUser.studentCompleted
                  ? 'Update Student Information'
                  : 'Save Student Information'}
              </button>
            </div>
          </form>
        </section>

        {/* SECTION 2: WANT TO BE A FREELANCER? */}
        <section className="bg-white border border-[#dceae8] rounded-xl p-6 sm:p-8 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-[#edf3f2]">
            <div>
              <h2 className="text-lg sm:text-xl font-bold text-slate-900">
                {currentUser.role === 'freelancer'
                  ? 'Freelancer Profile'
                  : 'Want to be a Freelancer?'}
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 mt-1">
                Fill in the details shown on your campus card. Rank and completed count are tracked automatically.
              </p>
            </div>
            {currentUser.role === 'freelancer' && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-[#fbe3e8] text-[#2f7572] text-xs font-semibold">
                Active Freelancer
              </span>
            )}
          </div>

          {!currentUser.studentCompleted ? (
            <div className="mt-5 p-4 rounded-lg border border-[#dceae8] bg-[#fafcfc] flex items-center gap-3 text-xs sm:text-sm text-slate-600">
              <Lock className="w-4 h-4 text-[#2f7572] shrink-0" />
              <span>
                Save your <strong>Basic Student Information</strong> above first to apply as a Freelancer.
              </span>
            </div>
          ) : (
            <form onSubmit={handleRegisterFreelancer} className="mt-6 space-y-7">
              {/* Read-only Student Identity Ledger */}
              <div className="px-4 py-3 rounded-lg bg-[#f6fbfa] border border-[#dfecea] grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <div>
                  <span className="text-slate-500 block">
                    Card Display Name
                  </span>
                  <span className="font-semibold text-slate-900 text-sm">
                    {currentUser.name}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block">College</span>
                  <span className="font-semibold text-slate-900 text-sm">
                    {currentUser.college}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block">Year & Branch</span>
                  <span className="font-semibold text-slate-900 text-sm">
                    {currentUser.yearBranch}
                  </span>
                </div>
              </div>

              {/* 0. Profile Picture Upload & Edit */}
              <div className="space-y-3">
                <div className="pb-2 border-b border-[#edf3f2]">
                  <h3 className="text-sm font-bold text-slate-900">
                    Profile Picture
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Shown on your portrait freelancer card across the Homepage and Custom Services.
                  </p>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center gap-4 p-4 rounded-xl border border-[#dfecea] bg-[#fafdfd]">
                  <div className="relative w-24 aspect-[5/6] rounded-xl overflow-hidden border border-[#cfe2df] bg-[#ebf6f5] shrink-0">
                    <img
                      src={previewPortraitUrl}
                      alt={`${currentUser.name} portrait preview`}
                      className="w-full h-full object-cover object-top"
                    />
                    <span className="absolute bottom-1.5 left-1.5 px-2 py-0.5 rounded-full bg-black/45 backdrop-blur-sm text-[10px] font-semibold text-white">
                      {hasCustomPhoto ? 'Uploaded' : 'Default'}
                    </span>
                  </div>

                  <div className="flex-1 min-w-0 space-y-2.5">
                    <input
                      ref={photoInputRef}
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      onChange={handlePhotoUploadChange}
                      className="hidden"
                      aria-label="Upload freelancer profile picture"
                    />

                    <div className="flex flex-wrap items-center gap-2.5">
                      <button
                        type="button"
                        disabled={photoUploading}
                        onClick={() => photoInputRef.current?.click()}
                        className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#2f7572] hover:bg-[#245e5b] text-white text-xs sm:text-sm font-semibold transition-colors cursor-pointer disabled:opacity-60"
                      >
                        {hasCustomPhoto ? (
                          <Camera className="w-4 h-4 shrink-0" />
                        ) : (
                          <Upload className="w-4 h-4 shrink-0" />
                        )}
                        <span>
                          {photoUploading
                            ? 'Processing...'
                            : hasCustomPhoto
                              ? 'Change Picture'
                              : 'Upload Profile Picture'}
                        </span>
                      </button>

                      {hasCustomPhoto && (
                        <button
                          type="button"
                          onClick={() => {
                            setFreelancerForm((p) => ({ ...p, avatar: '' }));
                            showToast?.('Reverted to default portrait');
                          }}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#e3d2d6] bg-white hover:bg-rose-50 text-rose-700 text-xs sm:text-sm font-medium transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5 shrink-0" />
                          <span>Remove</span>
                        </button>
                      )}
                    </div>

                    <p className="text-[11px] text-slate-500">
                      Portrait photo recommended (JPG, PNG, or WebP, max 10 MB). You can replace or remove it anytime.
                    </p>
                  </div>
                </div>
              </div>

              {/* 1. Role, Pricing & Availability */}
              <div className="space-y-4">
                <div className="pb-2 border-b border-[#edf3f2]">
                  <h3 className="text-sm font-bold text-slate-900">
                    Role & Availability
                  </h3>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <label className={fieldLabelClass}>
                      Role Title <span className="text-[#2f7572]">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={freelancerForm.role}
                      onChange={(e) =>
                        setFreelancerForm((p) => ({
                          ...p,
                          role: e.target.value,
                        }))
                      }
                      placeholder="e.g. Brand & UI Designer"
                      className={inputBoxClass}
                    />
                  </div>

                  <div>
                    <label className={fieldLabelClass}>
                      Minimum Project Price (Starting From){' '}
                      <span className="text-[#2f7572]">*</span>
                    </label>
                    <div className="flex rounded-lg border border-[#cfe2df] bg-white focus-within:border-[#2f7572] focus-within:ring-2 focus-within:ring-[#2f7572]/10 transition-all overflow-hidden">
                      <span className="px-3.5 py-2.5 bg-[#f4f9f8] border-r border-[#dceae8] text-sm font-semibold text-slate-600 select-none">
                        ₹
                      </span>
                      <input
                        type="number"
                        min={49}
                        required
                        value={freelancerForm.startingPrice}
                        onChange={(e) =>
                          setFreelancerForm((p) => ({
                            ...p,
                            startingPrice: e.target.value,
                          }))
                        }
                        className="w-full px-3.5 py-2.5 bg-white text-sm text-slate-900 focus:outline-none"
                      />
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <label className={fieldLabelClass}>
                      Campus Status <span className="text-[#2f7572]">*</span>
                    </label>
                    <div className="relative">
                      <select
                        value={freelancerForm.status}
                        onChange={(e) =>
                          setFreelancerForm((p) => ({
                            ...p,
                            status: e.target.value,
                          }))
                        }
                        className={selectBoxClass}
                      >
                        {FREELANCER_STATUS_OPTIONS.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                      <ChevronDown className="w-4 h-4 text-slate-400 pointer-events-none absolute right-3 top-1/2 -translate-y-1/2" />
                    </div>
                  </div>

                  <div>
                    <label className={fieldLabelClass}>
                      Typical Response Time{' '}
                      <span className="text-[#2f7572]">*</span>
                    </label>
                    <div className="relative">
                      <select
                        value={freelancerForm.responseTime}
                        onChange={(e) =>
                          setFreelancerForm((p) => ({
                            ...p,
                            responseTime: e.target.value,
                          }))
                        }
                        className={selectBoxClass}
                      >
                        {FREELANCER_RESPONSE_OPTIONS.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                      <ChevronDown className="w-4 h-4 text-slate-400 pointer-events-none absolute right-3 top-1/2 -translate-y-1/2" />
                    </div>
                  </div>
                </div>
              </div>

              {/* 2. Domain & Cascading Specialist Select Bars */}
              <div className="space-y-4">
                <div className="pb-2 border-b border-[#edf3f2]">
                  <h3 className="text-sm font-bold text-slate-900">
                    Domain & Specialty
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Pick your main domain first, then select your specialties from the matching list.
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-5 items-start">
                  {/* Main Domain Select Bar */}
                  <div className="relative" ref={domainSelectRef}>
                    <label className={fieldLabelClass}>
                      Domain <span className="text-[#2f7572]">*</span>
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        setSpecialistSelectOpen(false);
                        setDomainSelectOpen((v) => !v);
                      }}
                      aria-expanded={domainSelectOpen}
                      className={`w-full px-3.5 py-2.5 rounded-lg border text-left text-sm flex items-center justify-between gap-2 transition-all ${
                        domainSelectOpen
                          ? 'border-[#2f7572] bg-white ring-2 ring-[#2f7572]/10'
                          : 'border-[#cfe2df] bg-white hover:border-[#5cbdb9]'
                      }`}
                    >
                      <span
                        className={`truncate ${
                          activeDomainOption
                            ? 'text-slate-900 font-medium'
                            : 'text-slate-400'
                        }`}
                      >
                        {activeDomainOption
                          ? activeDomainOption.domain
                          : 'Select main domain'}
                      </span>
                      <ChevronDown
                        className={`w-4 h-4 text-slate-400 shrink-0 transition-transform duration-150 ${
                          domainSelectOpen ? 'rotate-180 text-[#2f7572]' : ''
                        }`}
                      />
                    </button>

                    {domainSelectOpen && (
                      <div className="absolute left-0 right-0 top-full mt-1.5 bg-white border border-[#cfe2df] rounded-xl shadow-[0_14px_34px_-12px_rgba(15,23,42,0.18)] py-1.5 z-30">
                        {FREELANCER_DOMAIN_OPTIONS.map((opt) => {
                          const isSelected = activeDomainOption?.id === opt.id;
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() => {
                                const isSameDomain =
                                  activeDomainOption?.id === opt.id;
                                setFreelancerForm((p) => ({
                                  ...p,
                                  domain: opt.domain,
                                  customCoreSkills: isSameDomain
                                    ? p.customCoreSkills
                                    : [],
                                  specialistIn: isSameDomain
                                    ? p.specialistIn
                                    : '',
                                }));
                                setDomainSelectOpen(false);
                                setSpecialistSelectOpen(true);
                              }}
                              className={`w-full px-3.5 py-2.5 text-left flex items-start justify-between gap-3 transition-colors ${
                                isSelected
                                  ? 'bg-[#ebf6f5]/80 text-[#2f7572]'
                                  : 'hover:bg-[#f6fbfa] text-slate-800'
                              }`}
                            >
                              <div className="min-w-0">
                                <p className="text-sm font-semibold leading-snug">
                                  {opt.domain}
                                </p>
                                <p className="text-[11px] text-slate-500 mt-0.5 leading-snug">
                                  {opt.hint}
                                </p>
                              </div>
                              {isSelected && (
                                <Check className="w-4 h-4 text-[#2f7572] shrink-0 mt-0.5" />
                              )}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* Specialist Select Bar */}
                  <div className="relative" ref={specialistSelectRef}>
                    <label className={fieldLabelClass}>
                      Specialist In <span className="text-[#2f7572]">*</span>
                    </label>

                    {!activeDomainOption ? (
                      <div className="w-full px-3.5 py-2.5 rounded-lg border border-dashed border-[#d7e5e3] bg-[#fafcfc] text-sm text-slate-400">
                        Select a domain first to open specialties
                      </div>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            setDomainSelectOpen(false);
                            setSpecialistSelectOpen((v) => !v);
                          }}
                          aria-expanded={specialistSelectOpen}
                          className={`w-full px-3.5 py-2.5 rounded-lg border text-left text-sm flex items-center justify-between gap-2 transition-all ${
                            specialistSelectOpen
                              ? 'border-[#2f7572] bg-white ring-2 ring-[#2f7572]/10'
                              : 'border-[#cfe2df] bg-white hover:border-[#5cbdb9]'
                          }`}
                        >
                          <span
                            className={`truncate ${
                              selectedSpecialists.length > 0
                                ? 'text-slate-900 font-medium'
                                : 'text-slate-400'
                            }`}
                          >
                            {selectedSpecialists.length > 0
                              ? selectedSpecialists.join(', ')
                              : `Select ${activeDomainOption.domain} specialties`}
                          </span>
                          <ChevronDown
                            className={`w-4 h-4 text-slate-400 shrink-0 transition-transform duration-150 ${
                              specialistSelectOpen
                                ? 'rotate-180 text-[#2f7572]'
                                : ''
                            }`}
                          />
                        </button>

                        {specialistSelectOpen && (
                          <div className="absolute left-0 right-0 top-full mt-1.5 bg-white border border-[#cfe2df] rounded-xl shadow-[0_14px_34px_-12px_rgba(15,23,42,0.18)] overflow-hidden z-30">
                            <div className="px-3.5 py-2 bg-[#f7fbfa] border-b border-[#edf3f2] flex items-center justify-between gap-2">
                              <span className="text-xs font-semibold text-[#2f7572] truncate">
                                {activeDomainOption.domain} Options
                              </span>
                              {selectedSpecialists.length > 0 && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setFreelancerForm((p) => ({
                                      ...p,
                                      customCoreSkills: [],
                                      specialistIn: '',
                                    }))
                                  }
                                  className="text-xs font-medium text-slate-500 hover:text-[#2f7572]"
                                >
                                  Clear
                                </button>
                              )}
                            </div>

                            <div className="max-h-56 overflow-y-auto thin-scrollbar py-1">
                              {activeDomainOption.specialists.map((specLabel) => {
                                const isChecked =
                                  selectedSpecialists.includes(specLabel);
                                return (
                                  <button
                                    key={specLabel}
                                    type="button"
                                    onClick={() =>
                                      toggleSpecialistOption(specLabel)
                                    }
                                    aria-pressed={isChecked}
                                    className={`w-full px-3.5 py-2.5 text-left text-sm flex items-center gap-3 transition-colors ${
                                      isChecked
                                        ? 'bg-[#ebf6f5]/70 text-[#2f7572] font-medium'
                                        : 'text-slate-700 hover:bg-[#f6fbfa]'
                                    }`}
                                  >
                                    <span
                                      className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 transition-colors ${
                                        isChecked
                                          ? 'bg-[#2f7572] border-[#2f7572] text-white'
                                          : 'border-[#cbd5e1] bg-white'
                                      }`}
                                    >
                                      {isChecked && (
                                        <Check className="w-3 h-3" />
                                      )}
                                    </span>
                                    <span className="truncate">{specLabel}</span>
                                  </button>
                                );
                              })}
                            </div>

                            <div className="px-3.5 py-2 border-t border-[#edf3f2] bg-[#fafdfd] flex items-center justify-between">
                              <span className="text-xs text-slate-500">
                                {selectedSpecialists.length} selected
                              </span>
                              <button
                                type="button"
                                onClick={() => setSpecialistSelectOpen(false)}
                                className="px-3 py-1 rounded-md bg-[#2f7572] hover:bg-[#245e5b] text-white text-xs font-semibold transition-colors"
                              >
                                Done
                              </button>
                            </div>
                          </div>
                        )}

                        {selectedSpecialists.length > 0 && (
                          <div className="mt-2.5 flex flex-wrap gap-1.5">
                            {selectedSpecialists.map((specLabel) => (
                              <span
                                key={specLabel}
                                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#ebf6f5] border border-[#cfe2df] text-xs font-medium text-[#2f7572]"
                              >
                                <span>{specLabel}</span>
                                <button
                                  type="button"
                                  onClick={() =>
                                    toggleSpecialistOption(specLabel)
                                  }
                                  aria-label={`Remove ${specLabel}`}
                                  className="text-[#2f7572]/70 hover:text-[#2f7572]"
                                >
                                  <X className="w-3 h-3" />
                                </button>
                              </span>
                            ))}
                          </div>
                        )}
                      </>
                    )}
                  </div>
                </div>
              </div>

              {/* 3. About & Portfolio Link */}
              <div className="space-y-4">
                <div className="pb-2 border-b border-[#edf3f2]">
                  <h3 className="text-sm font-bold text-slate-900">
                    About & Portfolio
                  </h3>
                </div>

                <div>
                  <label className={fieldLabelClass}>
                    Description <span className="text-[#2f7572]">*</span>
                  </label>
                  <textarea
                    rows={3}
                    required
                    value={freelancerForm.bio}
                    onChange={(e) =>
                      setFreelancerForm((p) => ({ ...p, bio: e.target.value }))
                    }
                    placeholder="Write briefly about your past projects, tools you use, and how students can work with you..."
                    className={`${inputBoxClass} resize-y`}
                  />
                </div>

                <div>
                  <label className={fieldLabelClass}>
                    Portfolio & Works Link
                  </label>
                  <div className="relative">
                    <input
                      type="text"
                      value={freelancerForm.portfolioUrl}
                      onChange={(e) =>
                        setFreelancerForm((p) => ({
                          ...p,
                          portfolioUrl: e.target.value,
                        }))
                      }
                      placeholder="https://behance.net/yourname or GitHub / Drive link"
                      className={`${inputBoxClass} pr-9`}
                    />
                    <ExternalLink className="w-4 h-4 text-slate-400 pointer-events-none absolute right-3 top-1/2 -translate-y-1/2" />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className={fieldLabelClass}>
                      Telegram Link / Handle
                    </label>
                    <input
                      type="text"
                      value={freelancerForm.telegramUrl || ''}
                      onChange={(e) =>
                        setFreelancerForm((p) => ({
                          ...p,
                          telegramUrl: e.target.value,
                        }))
                      }
                      placeholder="https://t.me/username or @username"
                      className={inputBoxClass}
                    />
                  </div>
                  <div>
                    <label className={fieldLabelClass}>
                      LinkedIn Profile Link
                    </label>
                    <input
                      type="text"
                      value={freelancerForm.linkedinUrl || ''}
                      onChange={(e) =>
                        setFreelancerForm((p) => ({
                          ...p,
                          linkedinUrl: e.target.value,
                        }))
                      }
                      placeholder="https://linkedin.com/in/yourname"
                      className={inputBoxClass}
                    />
                  </div>
                </div>
              </div>

              {/* 4. Skills & Achievements */}
              <div className="space-y-6">
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#edf3f2] mb-3.5">
                    <h3 className="text-sm font-bold text-slate-900">Skills</h3>
                    <span className="text-xs text-slate-500">
                      First 3 required, 2 optional
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {freelancerForm.skills.map((val, idx) => {
                      const isReq = idx < 3;
                      return (
                        <div
                          key={idx}
                          className="flex rounded-lg border border-[#cfe2df] bg-white focus-within:border-[#2f7572] focus-within:ring-2 focus-within:ring-[#2f7572]/10 transition-all overflow-hidden"
                        >
                          <span className="px-2.5 py-2.5 bg-[#f7fbfa] border-r border-[#e5efed] text-xs font-semibold text-slate-500 tabular-nums select-none shrink-0">
                            0{idx + 1}
                          </span>
                          <input
                            type="text"
                            required={isReq}
                            value={val}
                            onChange={(e) =>
                              setFreelancerForm((p) => {
                                const next = [...p.skills];
                                next[idx] = e.target.value;
                                return { ...p, skills: next };
                              })
                            }
                            placeholder={
                              isReq ? 'Required skill *' : 'Optional skill'
                            }
                            className="w-full px-3 py-2 bg-white text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
                          />
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#edf3f2] mb-3.5">
                    <h3 className="text-sm font-bold text-slate-900">
                      Achievements
                    </h3>
                    <span className="text-xs text-slate-500">
                      First 3 required, 2 optional
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {freelancerForm.achievements.map((val, idx) => {
                      const isReq = idx < 3;
                      return (
                        <div
                          key={idx}
                          className="flex rounded-lg border border-[#cfe2df] bg-white focus-within:border-[#2f7572] focus-within:ring-2 focus-within:ring-[#2f7572]/10 transition-all overflow-hidden"
                        >
                          <span className="px-2.5 py-2.5 bg-[#f7fbfa] border-r border-[#e5efed] text-xs font-semibold text-slate-500 tabular-nums select-none shrink-0">
                            0{idx + 1}
                          </span>
                          <input
                            type="text"
                            required={isReq}
                            value={val}
                            onChange={(e) =>
                              setFreelancerForm((p) => {
                                const next = [...p.achievements];
                                next[idx] = e.target.value;
                                return { ...p, achievements: next };
                              })
                            }
                            placeholder={
                              isReq
                                ? 'Required achievement *'
                                : 'Optional achievement'
                            }
                            className="w-full px-3 py-2 bg-white text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
                          />
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="pt-5 border-t border-[#edf3f2] flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs text-slate-500">
                  Your profile updates immediately on Know Our Freelancers and Custom Template pages.
                </p>
                <button
                  type="submit"
                  className="px-6 py-2.5 rounded-lg bg-[#2f7572] hover:bg-[#245e5b] text-white text-sm font-semibold shadow-sm transition-colors"
                >
                  {currentUser.role === 'freelancer'
                    ? 'Update Freelancer Profile'
                    : 'Register as a Freelancer'}
                </button>
              </div>
            </form>
          )}
        </section>

        {/* Classic Account Password Section */}
        {currentUser.authSource === 'backend' && (
          <section className="bg-white border border-[#dceae8] rounded-xl px-5 py-5 sm:px-6 shadow-[0_1px_2px_rgba(15,23,42,0.04)] flex flex-wrap items-center justify-between gap-4">
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-semibold text-slate-900">
                Email Login Password
              </h2>
              <p className="mt-0.5 text-xs sm:text-sm text-slate-500">
                {currentUser.hasPassword
                  ? 'Password is set. Use Forgot Password on the login screen if you ever need to reset it.'
                  : 'Add a password so you can also sign in with your email address alongside Google.'}
              </p>
            </div>
            {currentUser.hasPassword ? (
              <span className="inline-flex items-center px-3 py-1 rounded-md border border-[#cfe2df] bg-[#fafdfd] text-xs font-semibold text-[#2f7572]">
                Active
              </span>
            ) : (
              <button
                type="button"
                onClick={() => openSetPasswordModal?.()}
                className="px-4 py-2 rounded-lg bg-[#2f7572] hover:bg-[#245e5b] text-white text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
              >
                Set Password
              </button>
            )}
          </section>
        )}
      </div>
    </main>
  );
}
