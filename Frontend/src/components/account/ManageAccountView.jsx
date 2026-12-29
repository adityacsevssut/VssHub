'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Camera,
  Check,
  CheckCircle2,
  ChevronDown,
  ExternalLink,
  Loader2,
  Lock,
  LogOut,
  Search,
  Trash2,
  Upload,
  User,
  X,
} from 'lucide-react';
import BackButton from '@/components/common/BackButton';
import FreelancerCard from '@/components/common/FreelancerCard';
import {
  FREELANCER_DOMAIN_OPTIONS,
  FREELANCER_RESPONSE_OPTIONS,
  STREAM_OPTIONS,
  getBranchOptionsForStream,
  getYearOptionsForStream,
} from '@/data/categories';
import { apiRequest } from '@/lib/apiClient';
import {
  compressProfileImageFile,
  getFreelancerDomainOption,
  resolveFreelancerPortrait,
  resolveFreelancerThumbnail,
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
  studentSaving = false,
  handleRegisterFreelancer,
  freelancerSaving = false,
  onUploadFreelancerAvatar,
  onRemoveFreelancerAvatar,
  onUploadFreelancerThumbnail,
  onRemoveFreelancerThumbnail,
  handleLogout,
  openSetPasswordModal,
  activeProjectsCount = 0,
  onDeleteAccount,
  accountDeleting = false,
  showToast,
  goHome,
  backLabel = 'Back to Home',
}) {
  const photoInputRef = useRef(null);
  const thumbInputRef = useRef(null);
  const [photoUploading, setPhotoUploading] = useState(false);
  const [thumbUploading, setThumbUploading] = useState(false);
  const [photoMeta, setPhotoMeta] = useState(null);
  const [thumbMeta, setThumbMeta] = useState(null);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');

  // College autocomplete state (ScholarDB primary -> OpenAlex fallback -> manual / Other)
  const collegeBoxRef = useRef(null);
  const [collegeDropdownOpen, setCollegeDropdownOpen] = useState(false);
  const [collegeManualMode, setCollegeManualMode] = useState(false);
  const [collegeSearching, setCollegeSearching] = useState(false);
  const [collegeSuggestions, setCollegeSuggestions] = useState([]);
  const [collegeLimitReached, setCollegeLimitReached] = useState(false);
  const [collegeSearchDone, setCollegeSearchDone] = useState(false);

  const activeBranchOptions = getBranchOptionsForStream(studentForm.stream);
  const activeYearOptions = getYearOptionsForStream(studentForm.stream);
  const isCustomStream = studentForm.stream === 'Other';

  useEffect(() => {
    const handleOutside = (event) => {
      if (
        collegeBoxRef.current &&
        !collegeBoxRef.current.contains(event.target)
      ) {
        setCollegeDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  useEffect(() => {
    if (collegeManualMode || !collegeDropdownOpen) return undefined;
    const query = String(studentForm.college || '').trim();
    if (query.length < 2) {
      setCollegeSuggestions([]);
      setCollegeSearching(false);
      setCollegeSearchDone(false);
      return undefined;
    }

    let cancelled = false;
    setCollegeSearching(true);
    const timer = setTimeout(async () => {
      try {
        const res = await apiRequest(
          `/colleges/search?q=${encodeURIComponent(query)}`,
          { skipAuthRefresh: true }
        );
        if (cancelled) return;
        const list = Array.isArray(res?.data?.colleges)
          ? res.data.colleges
          : [];
        setCollegeSuggestions(list);
        setCollegeLimitReached(Boolean(res?.data?.limitReached));
        setCollegeSearchDone(true);
      } catch {
        if (cancelled) return;
        setCollegeSuggestions([]);
        setCollegeLimitReached(true);
        setCollegeSearchDone(true);
      } finally {
        if (!cancelled) setCollegeSearching(false);
      }
    }, 300);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [studentForm.college, collegeManualMode, collegeDropdownOpen]);

  const handleStreamChange = (nextStream) => {
    if (nextStream === 'Other') {
      setStudentForm((p) => ({
        ...p,
        stream: 'Other',
        branch: 'Other',
        year: 'Other',
      }));
      return;
    }
    const nextBranches = getBranchOptionsForStream(nextStream);
    const nextYears = getYearOptionsForStream(nextStream);
    setStudentForm((p) => ({
      ...p,
      stream: nextStream,
      customStream: '',
      branch: nextBranches.includes(p.branch) ? p.branch : nextBranches[0],
      customBranch: nextBranches.includes(p.branch) ? p.customBranch : '',
      year: nextYears.includes(p.year) ? p.year : nextYears[0],
      customYear: nextYears.includes(p.year) ? p.customYear : '',
    }));
  };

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
  const hasCustomThumbnail =
    Boolean(freelancerForm.thumbnail) &&
    !String(freelancerForm.thumbnail).startsWith('/images/categories/');
  const previewThumbnailUrl = resolveFreelancerThumbnail({
    domain: freelancerForm.domain || currentUser?.freelancerProfile?.domain,
    thumbnail: freelancerForm.thumbnail,
  });

  const handleThumbUploadChange = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setThumbUploading(true);
    try {
      const compressed = await compressProfileImageFile(file, {
        maxWidth: 1280,
        maxHeight: 800,
        targetBytes: 240 * 1024,
        maxHardBytes: 340 * 1024,
      });
      const kb = Math.max(1, Math.round(compressed.sizeBytes / 1024));
      setThumbMeta({ sizeKB: kb, format: compressed.format });

      if (onUploadFreelancerThumbnail) {
        const uploadedUrl = await onUploadFreelancerThumbnail(compressed.dataUrl);
        if (uploadedUrl) {
          setFreelancerForm((p) => ({ ...p, thumbnail: uploadedUrl }));
          showToast?.(`Service thumbnail uploaded (${kb} KB ${compressed.format})`);
          return;
        }
      }

      setFreelancerForm((p) => ({ ...p, thumbnail: compressed.dataUrl }));
      showToast?.(`Thumbnail compressed to ${kb} KB ${compressed.format}`);
    } catch (err) {
      showToast?.(err?.message || 'Could not upload service thumbnail');
    } finally {
      setThumbUploading(false);
    }
  };

  const handleRemoveThumb = async () => {
    setThumbUploading(true);
    try {
      if (onRemoveFreelancerThumbnail) {
        await onRemoveFreelancerThumbnail();
      }
      setFreelancerForm((p) => ({ ...p, thumbnail: '' }));
      setThumbMeta(null);
      showToast?.('Reverted to default category thumbnail');
    } catch (err) {
      showToast?.(err?.message || 'Could not remove service thumbnail');
    } finally {
      setThumbUploading(false);
    }
  };

  const handlePhotoUploadChange = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setPhotoUploading(true);
    try {
      const compressed = await compressProfileImageFile(file, {
        maxWidth: 960,
        maxHeight: 1200,
        targetBytes: 200 * 1024,
        maxHardBytes: 280 * 1024,
      });
      const kb = Math.max(1, Math.round(compressed.sizeBytes / 1024));
      const lowResHint =
        compressed.width && compressed.width < 480
          ? ' · Tip: use an 800px+ photo for sharpest HD'
          : '';
      setPhotoMeta({ sizeKB: kb, format: compressed.format });

      if (onUploadFreelancerAvatar) {
        const uploadedUrl = await onUploadFreelancerAvatar(compressed.dataUrl);
        if (uploadedUrl) {
          setFreelancerForm((p) => ({ ...p, avatar: uploadedUrl }));
          showToast?.(
            `Profile picture uploaded (${kb} KB ${compressed.format})${lowResHint}`
          );
          return;
        }
      }

      setFreelancerForm((p) => ({ ...p, avatar: compressed.dataUrl }));
      showToast?.(
        `Image compressed to ${kb} KB ${compressed.format}${lowResHint}`
      );
    } catch (err) {
      showToast?.(err?.message || 'Could not upload profile picture');
    } finally {
      setPhotoUploading(false);
    }
  };

  const handleRemovePhoto = async () => {
    setPhotoUploading(true);
    try {
      if (onRemoveFreelancerAvatar) {
        await onRemoveFreelancerAvatar();
      }
      setFreelancerForm((p) => ({ ...p, avatar: '' }));
      setPhotoMeta(null);
      showToast?.('Reverted to default portrait');
    } catch (err) {
      showToast?.(err?.message || 'Could not remove profile picture');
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
            {/* Row 1: Full Name + Stream */}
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
                  Stream <span className="text-[#2f7572]">*</span>
                </label>
                <div className="relative">
                  <select
                    value={studentForm.stream || 'B.Tech'}
                    onChange={(e) => handleStreamChange(e.target.value)}
                    className={selectBoxClass}
                  >
                    {STREAM_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="w-4 h-4 text-slate-400 pointer-events-none absolute right-3 top-1/2 -translate-y-1/2" />
                </div>
                {isCustomStream && (
                  <input
                    type="text"
                    required
                    value={studentForm.customStream || ''}
                    onChange={(e) =>
                      setStudentForm((p) => ({
                        ...p,
                        customStream: e.target.value,
                      }))
                    }
                    placeholder="Enter your stream (e.g. BCA, MCA, B.Sc, MBA)"
                    className={`${inputBoxClass} mt-2.5`}
                  />
                )}
              </div>
            </div>

            {/* Row 2: College Name with Autocomplete + Manual / Other fallback */}
            <div ref={collegeBoxRef} className="relative">
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <label className="block text-[13px] font-semibold text-slate-700">
                  College / University Name <span className="text-[#2f7572]">*</span>
                </label>
                <button
                  type="button"
                  onClick={() => {
                    const nextManual = !collegeManualMode;
                    setCollegeManualMode(nextManual);
                    setCollegeDropdownOpen(!nextManual);
                  }}
                  className="text-xs font-medium text-[#2f7572] hover:underline cursor-pointer"
                >
                  {collegeManualMode ? 'Search list instead' : 'Other (type manually)'}
                </button>
              </div>

              <div className="relative">
                {!collegeManualMode && (
                  <Search className="w-4 h-4 text-slate-400 pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2" />
                )}
                <input
                  type="text"
                  required
                  value={studentForm.college}
                  onFocus={() => {
                    if (!collegeManualMode) setCollegeDropdownOpen(true);
                  }}
                  onChange={(e) => {
                    setStudentForm((p) => ({ ...p, college: e.target.value }));
                    if (!collegeManualMode) setCollegeDropdownOpen(true);
                  }}
                  placeholder={
                    collegeManualMode
                      ? 'Type your college or university name'
                      : 'Start typing to search your college or university...'
                  }
                  className={`${inputBoxClass} ${
                    !collegeManualMode ? 'pl-10 pr-10' : ''
                  }`}
                />
                {!collegeManualMode && collegeSearching && (
                  <Loader2 className="w-4 h-4 animate-spin text-[#2f7572] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                )}
              </div>

              {collegeLimitReached && !collegeManualMode && (
                <p className="mt-1.5 text-xs text-slate-500">
                  College lookup limit reached — you can keep typing your college name manually.
                </p>
              )}

              {!collegeManualMode &&
                collegeDropdownOpen &&
                String(studentForm.college || '').trim().length >= 2 && (
                  <div className="absolute left-0 right-0 top-full mt-1.5 z-30 rounded-lg border border-[#d5e3e1] bg-white shadow-[0_14px_32px_-12px_rgba(15,23,42,0.18)] max-h-60 overflow-y-auto thin-scrollbar">
                    {collegeSearching ? (
                      <div className="px-4 py-3 text-xs text-slate-500 flex items-center gap-2">
                        <Loader2 className="w-3.5 h-3.5 animate-spin text-[#2f7572]" />
                        <span>Searching colleges...</span>
                      </div>
                    ) : collegeSuggestions.length > 0 ? (
                      <div className="py-1">
                        {collegeSuggestions.map((item) => (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => {
                              setStudentForm((p) => ({
                                ...p,
                                college: item.name,
                              }));
                              setCollegeDropdownOpen(false);
                            }}
                            className="w-full text-left px-4 py-2.5 hover:bg-[#f4fbfa] transition-colors border-b border-[#f0f6f5] last:border-b-0 cursor-pointer"
                          >
                            <p className="text-sm font-medium text-slate-900">
                              {item.name}
                            </p>
                            {item.location && (
                              <p className="text-xs text-slate-500 mt-0.5">
                                {item.location}
                              </p>
                            )}
                          </button>
                        ))}
                      </div>
                    ) : collegeSearchDone ? (
                      <p className="px-4 py-2.5 text-xs text-slate-500">
                        No matching college found. You can select Other below to keep what you typed.
                      </p>
                    ) : null}

                    <button
                      type="button"
                      onClick={() => {
                        setCollegeManualMode(true);
                        setCollegeDropdownOpen(false);
                      }}
                      className="w-full text-left px-4 py-2.5 bg-[#fafdfd] hover:bg-[#ebf6f5] border-t border-[#e5eeee] text-xs font-semibold text-[#2f7572] transition-colors cursor-pointer"
                    >
                      Other — My college isn&apos;t listed (enter manually)
                    </button>
                  </div>
                )}
            </div>

            {/* Row 3: Branch + Academic Year (dynamic per Stream, each with Other) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <label className={fieldLabelClass}>
                  Branch <span className="text-[#2f7572]">*</span>
                </label>
                {!isCustomStream && (
                  <div className="relative">
                    <select
                      value={studentForm.branch}
                      onChange={(e) =>
                        setStudentForm((p) => ({
                          ...p,
                          branch: e.target.value,
                        }))
                      }
                      className={selectBoxClass}
                    >
                      {activeBranchOptions.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                    <ChevronDown className="w-4 h-4 text-slate-400 pointer-events-none absolute right-3 top-1/2 -translate-y-1/2" />
                  </div>
                )}
                {(isCustomStream || studentForm.branch === 'Other') && (
                  <input
                    type="text"
                    required
                    value={studentForm.customBranch || ''}
                    onChange={(e) =>
                      setStudentForm((p) => ({
                        ...p,
                        customBranch: e.target.value,
                      }))
                    }
                    placeholder="Enter your branch / specialization"
                    className={`${inputBoxClass} ${!isCustomStream ? 'mt-2.5' : ''}`}
                  />
                )}
              </div>

              <div>
                <label className={fieldLabelClass}>
                  Academic Year <span className="text-[#2f7572]">*</span>
                </label>
                {!isCustomStream && (
                  <div className="relative">
                    <select
                      value={studentForm.year}
                      onChange={(e) =>
                        setStudentForm((p) => ({
                          ...p,
                          year: e.target.value,
                        }))
                      }
                      className={selectBoxClass}
                    >
                      {activeYearOptions.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                    <ChevronDown className="w-4 h-4 text-slate-400 pointer-events-none absolute right-3 top-1/2 -translate-y-1/2" />
                  </div>
                )}
                {(isCustomStream || studentForm.year === 'Other') && (
                  <input
                    type="text"
                    required
                    value={studentForm.customYear || ''}
                    onChange={(e) =>
                      setStudentForm((p) => ({
                        ...p,
                        customYear: e.target.value,
                      }))
                    }
                    placeholder="Enter your academic year (e.g. 5th Year, Final)"
                    className={`${inputBoxClass} ${!isCustomStream ? 'mt-2.5' : ''}`}
                  />
                )}
              </div>
            </div>

            <div className="pt-4 border-t border-[#edf3f2] flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs text-slate-500">
                You can purchase templates and message freelancers immediately after saving.
              </p>
              <button
                type="submit"
                disabled={studentSaving}
                className="px-5 py-2.5 rounded-lg bg-[#2f7572] hover:bg-[#245e5b] text-white text-sm font-semibold shadow-sm inline-flex items-center gap-2 transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {studentSaving && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>
                  {currentUser.studentCompleted
                    ? 'Update Student Information'
                    : 'Save Student Information'}
                </span>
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
                Fill in the details shown on your campus card. Completed count and ratings are tracked automatically.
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

              {/* 0. Profile Picture, Service Thumbnail & Live Card Demo */}
              <div className="space-y-4">
                <div className="pb-2 border-b border-[#edf3f2]">
                  <h3 className="text-sm font-bold text-slate-900">
                    Profile Picture & Service Thumbnail
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Upload both images below and check the live card preview so you know where each appears.
                  </p>
                </div>

                {/* Profile Picture Upload */}
                <div className="flex flex-col sm:flex-row sm:items-center gap-5 sm:gap-6 p-4 sm:p-5 rounded-xl border border-[#dfecea] bg-[#fafdfd]">
                  <div className="relative w-40 sm:w-44 aspect-[4/5] mx-auto sm:mx-0 rounded-xl overflow-hidden border border-[#cfe2df] bg-[#ebf6f5] shadow-sm shrink-0">
                    <img
                      src={previewPortraitUrl}
                      alt={`${currentUser.name} portrait preview`}
                      onError={() => {
                        if (hasCustomPhoto) {
                          showToast?.(
                            'Uploaded image could not load. Please check that the storage bucket is public.'
                          );
                        }
                      }}
                      className="w-full h-full object-cover object-top"
                    />
                    <span className="absolute bottom-2 left-2 px-2.5 py-0.5 rounded-full bg-black/55 backdrop-blur-sm text-[11px] font-semibold text-white">
                      {hasCustomPhoto ? 'Uploaded' : 'Default'}
                    </span>
                    {photoMeta && (
                      <span className="absolute top-2 right-2 px-2 py-0.5 rounded-full bg-[#2f7572]/90 backdrop-blur-sm text-[10px] font-semibold text-white">
                        {photoMeta.sizeKB} KB · {photoMeta.format}
                      </span>
                    )}
                  </div>

                  <div className="flex-1 min-w-0 space-y-2.5">
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#2f7572]">
                      1. Profile Picture (Portrait)
                    </p>
                    <p className="text-xs text-slate-500 leading-relaxed">
                      Shown as your portrait card on the Homepage and as the small circular avatar beside your name inside Custom Services. Optimized for crisp HD (under 200 KB).
                    </p>
                    <input
                      ref={photoInputRef}
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      onChange={handlePhotoUploadChange}
                      className="hidden"
                      aria-label="Upload freelancer profile picture"
                    />

                    <div className="flex flex-wrap items-center gap-2.5 pt-1">
                      <button
                        type="button"
                        disabled={photoUploading}
                        onClick={() => photoInputRef.current?.click()}
                        className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#2f7572] hover:bg-[#245e5b] text-white text-xs sm:text-sm font-semibold transition-colors cursor-pointer disabled:opacity-60"
                      >
                        {photoUploading ? (
                          <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                        ) : hasCustomPhoto ? (
                          <Camera className="w-4 h-4 shrink-0" />
                        ) : (
                          <Upload className="w-4 h-4 shrink-0" />
                        )}
                        <span>
                          {photoUploading
                            ? 'Compressing & Uploading...'
                            : hasCustomPhoto
                              ? 'Change Profile Picture'
                              : 'Upload Profile Picture'}
                        </span>
                      </button>

                      {hasCustomPhoto && (
                        <button
                          type="button"
                          disabled={photoUploading}
                          onClick={handleRemovePhoto}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#e3d2d6] bg-white hover:bg-rose-50 text-rose-700 text-xs sm:text-sm font-medium transition-colors cursor-pointer disabled:opacity-60"
                        >
                          <Trash2 className="w-3.5 h-3.5 shrink-0" />
                          <span>Remove</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {/* Service Card Thumbnail Upload (16:10 Landscape) */}
                <div className="flex flex-col sm:flex-row sm:items-center gap-5 sm:gap-6 p-4 sm:p-5 rounded-xl border border-[#dfecea] bg-[#fafdfd]">
                  <div className="relative w-full sm:w-64 aspect-[16/10] rounded-xl overflow-hidden border border-[#cfe2df] bg-[#ebf6f5] shadow-sm shrink-0">
                    <img
                      src={previewThumbnailUrl}
                      alt="Service card thumbnail preview"
                      onError={() => {
                        if (hasCustomThumbnail) {
                          showToast?.(
                            'Uploaded thumbnail could not load. Please check that the storage bucket is public.'
                          );
                        }
                      }}
                      className="w-full h-full object-cover object-center"
                    />
                    <span className="absolute bottom-2 left-2 px-2.5 py-0.5 rounded-full bg-black/55 backdrop-blur-sm text-[11px] font-semibold text-white">
                      {hasCustomThumbnail ? 'Uploaded' : 'Default'}
                    </span>
                    {thumbMeta && (
                      <span className="absolute top-2 right-2 px-2 py-0.5 rounded-full bg-[#2f7572]/90 backdrop-blur-sm text-[10px] font-semibold text-white">
                        {thumbMeta.sizeKB} KB · {thumbMeta.format}
                      </span>
                    )}
                  </div>

                  <div className="flex-1 min-w-0 space-y-2.5">
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#2f7572]">
                      2. Service Card Thumbnail (16:10 Cover)
                    </p>
                    <p className="text-xs text-slate-500 leading-relaxed">
                      Shown as the wide banner at the top of your card on Custom Service pages — use a crisp sample of your work (logo collage, website mockup, video still, or AI result). Optimized for crisp HD (under 240 KB).
                    </p>
                    <input
                      ref={thumbInputRef}
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      onChange={handleThumbUploadChange}
                      className="hidden"
                      aria-label="Upload service card thumbnail"
                    />

                    <div className="flex flex-wrap items-center gap-2.5 pt-1">
                      <button
                        type="button"
                        disabled={thumbUploading}
                        onClick={() => thumbInputRef.current?.click()}
                        className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#2f7572] hover:bg-[#245e5b] text-white text-xs sm:text-sm font-semibold transition-colors cursor-pointer disabled:opacity-60"
                      >
                        {thumbUploading ? (
                          <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                        ) : hasCustomThumbnail ? (
                          <Camera className="w-4 h-4 shrink-0" />
                        ) : (
                          <Upload className="w-4 h-4 shrink-0" />
                        )}
                        <span>
                          {thumbUploading
                            ? 'Compressing & Uploading...'
                            : hasCustomThumbnail
                              ? 'Change Thumbnail'
                              : 'Upload Thumbnail'}
                        </span>
                      </button>

                      {hasCustomThumbnail && (
                        <button
                          type="button"
                          disabled={thumbUploading}
                          onClick={handleRemoveThumb}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#e3d2d6] bg-white hover:bg-rose-50 text-rose-700 text-xs sm:text-sm font-medium transition-colors cursor-pointer disabled:opacity-60"
                        >
                          <Trash2 className="w-3.5 h-3.5 shrink-0" />
                          <span>Remove</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {/* Live Demo Preview of Custom Services Card */}
                <div className="p-4 sm:p-5 rounded-xl border border-dashed border-[#bcd7d3] bg-[#f7fbfa]">
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-3.5">
                    <div>
                      <p className="text-xs font-bold text-slate-900">
                        Live Card Preview (Custom Services Page)
                      </p>
                      <p className="text-[11px] text-slate-500">
                        Wide top image = Service Thumbnail · Small circular photo = Profile Picture
                      </p>
                    </div>
                    <span className="text-[11px] font-medium text-[#2f7572] bg-white border border-[#dceae8] px-2.5 py-0.5 rounded-full">
                      Demo Preview
                    </span>
                  </div>
                  <div className="max-w-xs mx-auto sm:mx-0">
                    <FreelancerCard
                      variant="extended"
                      isPreview
                      freelancer={{
                        id: currentUser?.freelancerProfile?.id || 'preview',
                        name: currentUser.name || 'Your Name',
                        college: currentUser.college || 'Your College',
                        role: freelancerForm.role || 'Your Role Title',
                        domain: freelancerForm.domain || 'Graphic Design',
                        specialistIn:
                          selectedSpecialists.length > 0
                            ? selectedSpecialists.join(', ')
                            : freelancerForm.specialistIn || 'Select your specialties below',
                        avatar: previewPortraitUrl,
                        thumbnail: previewThumbnailUrl,
                        thumbnailUrl: previewThumbnailUrl,
                        status: 'On Campus',
                        rating: currentUser?.freelancerProfile?.rating || 5.0,
                        lowestProjectCost:
                          Number(String(freelancerForm.startingPrice || '99').replace(/\D/g, '')) || 99,
                      }}
                    />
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
                    <label className={fieldLabelClass}>Campus Status</label>
                    <div className="w-full px-3.5 py-2.5 rounded-lg border border-[#dceae8] bg-[#f4fbfa] text-sm font-semibold text-[#2f7572] flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
                      <span>On Campus</span>
                    </div>
                    <p className="mt-1 text-[11px] text-slate-500">
                      Fixed as On Campus for every college student freelancer.
                    </p>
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
                      placeholder="https://www.linkedin.com/in/yourname"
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
                  Your profile updates immediately on Know Our Freelancers and Custom Projects pages.
                </p>
                <button
                  type="submit"
                  disabled={freelancerSaving || photoUploading || thumbUploading}
                  className="px-6 py-2.5 rounded-lg bg-[#2f7572] hover:bg-[#245e5b] text-white text-sm font-semibold shadow-sm inline-flex items-center gap-2 transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  {freelancerSaving && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>
                    {currentUser.role === 'freelancer'
                      ? 'Update Freelancer Profile'
                      : 'Register as a Freelancer'}
                  </span>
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

        {/* Classic Account Deletion Section (Bottom of Manage Your Account) */}
        <section className="bg-white border border-[#ebd2d6] rounded-xl px-5 py-5 sm:px-6 shadow-[0_1px_2px_rgba(15,23,42,0.04)] space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="min-w-0 max-w-2xl">
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-rose-600">
                Account Removal
              </p>
              <h2 className="mt-0.5 text-sm sm:text-base font-semibold text-slate-900">
                Delete Account
              </h2>
              <p className="mt-1 text-xs sm:text-sm text-slate-500 leading-relaxed">
                {activeProjectsCount > 0
                  ? `You currently have ${activeProjectsCount} ongoing ${
                      activeProjectsCount === 1 ? 'project' : 'projects'
                    }. You cannot delete your account while project work is in progress.`
                  : currentUser.role === 'freelancer'
                    ? 'Permanently delete your entire Fyvora account from the database — including your freelancer profile, uploaded images, ratings, reviews, feedback, cart, wishlist, and login credentials. This action cannot be undone.'
                    : 'Permanently delete your entire Fyvora account from the database — including your profile, ratings, feedback, cart, wishlist, and login credentials. This action cannot be undone.'}
              </p>
            </div>

            {!deleteOpen && (
              <button
                type="button"
                disabled={activeProjectsCount > 0 || accountDeleting}
                onClick={() => {
                  if (activeProjectsCount > 0) {
                    showToast?.(
                      'Complete all active project work before deleting your account.'
                    );
                    return;
                  }
                  setDeleteConfirmText('');
                  setDeleteOpen(true);
                }}
                className={`px-4 py-2 rounded-lg border text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 transition-colors shrink-0 ${
                  activeProjectsCount > 0
                    ? 'border-slate-200 bg-slate-50 text-slate-400 cursor-not-allowed'
                    : 'border-rose-200 bg-white hover:bg-rose-50 text-rose-700 cursor-pointer'
                }`}
              >
                <Trash2 className="w-3.5 h-3.5 shrink-0" />
                <span>Delete Account</span>
              </button>
            )}
          </div>

          {deleteOpen && activeProjectsCount === 0 && (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (deleteConfirmText.trim().toUpperCase() !== 'DELETE') {
                  showToast?.('Please type DELETE to confirm account deletion.');
                  return;
                }
                const ok = await onDeleteAccount?.(deleteConfirmText.trim());
                if (!ok) {
                  setDeleteConfirmText('');
                }
              }}
              className="pt-4 border-t border-[#f3e1e4] space-y-3"
            >
              <label
                htmlFor="fyvora-delete-confirm"
                className="block text-xs font-medium text-slate-700"
              >
                Type <span className="font-bold text-rose-700">DELETE</span> below to permanently remove your account.
              </label>
              <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
                <input
                  id="fyvora-delete-confirm"
                  type="text"
                  autoComplete="off"
                  value={deleteConfirmText}
                  onChange={(e) => setDeleteConfirmText(e.target.value)}
                  placeholder="Type DELETE"
                  className="w-full sm:w-56 px-3.5 py-2 rounded-lg border border-rose-200 bg-white text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-rose-400"
                />
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={accountDeleting}
                    onClick={() => {
                      setDeleteOpen(false);
                      setDeleteConfirmText('');
                    }}
                    className="px-4 py-2 rounded-lg border border-[#d5e3e1] bg-white hover:bg-slate-50 text-xs sm:text-sm font-medium text-slate-700 transition-colors cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={
                      accountDeleting ||
                      deleteConfirmText.trim().toUpperCase() !== 'DELETE'
                    }
                    className="px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:cursor-not-allowed"
                  >
                    {accountDeleting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    <span>Permanently Delete</span>
                  </button>
                </div>
              </div>
            </form>
          )}
        </section>
      </div>
    </main>
  );
}
