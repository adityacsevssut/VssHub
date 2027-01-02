'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Briefcase,
  Camera,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock,
  ExternalLink,
  GraduationCap,
  IdCard,
  Loader2,
  Lock,
  LogOut,
  Plus,
  Search,
  ShieldCheck,
  Trash2,
  Upload,
  User,
  X,
  XCircle,
} from 'lucide-react';
import BackButton from '@/components/common/BackButton';
import FreelancerCard from '@/components/common/FreelancerCard';
import VerifiedBadge, { getVerifiedBadgeVariant } from '@/components/common/VerifiedBadge';
import {
  FREELANCER_DOMAIN_OPTIONS,
  FREELANCER_RESPONSE_OPTIONS,
  STREAM_OPTIONS,
  getBranchOptionsForStream,
  getYearOptionsForStream,
} from '@/data/categories';
import { apiRequest } from '@/lib/apiClient';
import {
  DEFAULT_USER_ORGANIZATION,
  GOVT_ID_TYPES,
  compressProfileImageFile,
  computeStudentYearLabel,
  formatExperienceLabel,
  getFreelancerDomainOption,
  resolveFreelancerPortrait,
  resolveFreelancerThumbnail,
} from '@/utils/freelancer';

function createBlankRoleEntry() {
  return { domain: '', role: '', bio: '', thumbnailUrl: '', services: [] };
}

export default function ManageAccountView({
  currentUser,
  studentForm,
  setStudentForm,
  freelancerForm,
  setFreelancerForm,
  handleSaveStudentInfo,
  studentSaving = false,
  handleRegisterFreelancer,
  freelancerSaving = false,
  onUploadFreelancerAvatar,
  onRemoveFreelancerAvatar,
  onUploadFreelancerThumbnail,
  onRemoveFreelancerThumbnail,
  onUploadStudentId,
  onRemoveStudentId,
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
  const studentIdInputRef = useRef(null);
  const roleBannerInputRefs = useRef({});
  const [photoUploading, setPhotoUploading] = useState(false);
  const [roleBannerUploadingIdx, setRoleBannerUploadingIdx] = useState(null);
  const [roleBannerMetaMap, setRoleBannerMetaMap] = useState({});
  const [previewRoleIdx, setPreviewRoleIdx] = useState(0);
  const [studentIdUploading, setStudentIdUploading] = useState(false);
  const [photoMeta, setPhotoMeta] = useState(null);
  const [studentIdMeta, setStudentIdMeta] = useState(null);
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
  const isActiveFreelancer = currentUser.role === 'freelancer';
  const isSavedStudent =
    Boolean(currentUser.studentCompleted) && currentUser.isStudent === true;
  const isSavedUser =
    Boolean(currentUser.studentCompleted) && currentUser.isStudent === false;
  const isUserAccountMode = studentForm.isStudent === false;
  const liveComputedYear = computeStudentYearLabel({
    admissionYear: studentForm.admissionYear,
    passoutYear: studentForm.passoutYear,
  });
  const liveOrgLabel =
    String(studentForm.organizationName || currentUser.organizationName || '').trim() ||
    DEFAULT_USER_ORGANIZATION;
  const liveExpLabel = formatExperienceLabel(
    studentForm.yearsOfExperience !== '' && studentForm.yearsOfExperience !== undefined
      ? studentForm.yearsOfExperience
      : currentUser.yearsOfExperience
  );
  const currentCalYear = new Date().getFullYear();
  const admissionYearOptions = Array.from(
    { length: 20 },
    (_, i) => currentCalYear + 1 - i
  );
  const selectedAdmNum = Number(studentForm.admissionYear) || currentCalYear;
  const passoutYearOptions = Array.from(
    { length: 9 },
    (_, i) => selectedAdmNum + i
  );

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
    if (studentForm.isStudent !== true || collegeManualMode || !collegeDropdownOpen) {
      return undefined;
    }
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
  }, [studentForm.college, studentForm.isStudent, collegeManualMode, collegeDropdownOpen]);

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

  // Multi-role helpers (1..5 distinct domains with individual prices per service)
  const roleCount = Math.min(5, Math.max(1, Number(freelancerForm.roleCount) || 1));
  const rawRoleEntries = Array.isArray(freelancerForm.roleEntries)
    ? freelancerForm.roleEntries
    : [createBlankRoleEntry()];
  const visibleRoleEntries = Array.from({ length: roleCount }, (_, idx) =>
    rawRoleEntries[idx] ? rawRoleEntries[idx] : createBlankRoleEntry()
  );

  const handleRoleCountChange = (nextCount) => {
    const safeCount = Math.min(5, Math.max(1, Number(nextCount) || 1));
    setFreelancerForm((prev) => {
      const current = Array.isArray(prev.roleEntries)
        ? [...prev.roleEntries]
        : [createBlankRoleEntry()];
      while (current.length < safeCount) {
        current.push(createBlankRoleEntry());
      }
      return {
        ...prev,
        roleCount: safeCount,
        roleEntries: current.slice(0, Math.max(current.length, safeCount)),
      };
    });
  };

  const updateRoleEntry = (idx, updater) => {
    setFreelancerForm((prev) => {
      const next = Array.isArray(prev.roleEntries)
        ? [...prev.roleEntries]
        : [createBlankRoleEntry()];
      while (next.length <= idx) next.push(createBlankRoleEntry());
      next[idx] =
        typeof updater === 'function' ? updater(next[idx]) : { ...next[idx], ...updater };
      return { ...prev, roleEntries: next };
    });
  };

  const toggleRoleService = (idx, serviceName) => {
    updateRoleEntry(idx, (entry) => {
      const list = Array.isArray(entry.services) ? entry.services : [];
      const exists = list.some((s) => s.name === serviceName);
      const nextServices = exists
        ? list.filter((s) => s.name !== serviceName)
        : [...list, { name: serviceName, price: '' }];
      return { ...entry, services: nextServices };
    });
  };

  const updateRoleServicePrice = (idx, serviceName, priceValue) => {
    updateRoleEntry(idx, (entry) => {
      const list = Array.isArray(entry.services) ? entry.services : [];
      return {
        ...entry,
        services: list.map((s) =>
          s.name === serviceName ? { ...s, price: priceValue } : s
        ),
      };
    });
  };

  const fieldLabelClass =
    'block text-[12px] font-semibold text-slate-700 mb-1.5 tracking-[0.01em]';
  const inputBaseStyle =
    'w-full px-3.5 rounded-md border border-slate-300/90 bg-[#fafbfb] text-sm text-slate-900 placeholder:text-slate-400/90 shadow-[inset_0_1px_1px_rgba(15,23,42,0.035)] hover:border-slate-400 hover:bg-white focus:bg-white focus:outline-none focus:border-[#1f4f4d] focus:shadow-[0_0_0_3px_rgba(31,79,77,0.09)] transition-all duration-150';
  const inputBoxClass = `${inputBaseStyle} h-[42px] py-2`;
  const textareaBoxClass = `${inputBaseStyle} py-2.5 leading-relaxed`;
  const selectBoxClass = `${inputBaseStyle} h-[42px] py-2 pr-9 appearance-none cursor-pointer`;
  const primaryBtnClass =
    'px-5 py-2.5 rounded-md bg-[#1f4f4d] hover:bg-[#173d3b] active:bg-[#12302f] border border-[#183d3b] text-white text-sm font-medium tracking-[0.01em] shadow-[inset_0_1px_0_rgba(255,255,255,0.12),0_1px_2px_rgba(15,23,42,0.18)] inline-flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed';

  const primaryRoleEntry = visibleRoleEntries[0] || createBlankRoleEntry();
  const primaryDomainOpt = getFreelancerDomainOption(primaryRoleEntry.domain);
  const allEnteredPrices = visibleRoleEntries.flatMap((entry) =>
    (entry.services || [])
      .map((s) => Number(String(s.price ?? '').replace(/\D/g, '')))
      .filter((n) => Number.isFinite(n) && n >= 49)
  );
  const computedGlobalStartingPrice =
    allEnteredPrices.length > 0 ? Math.min(...allEnteredPrices) : 99;

  const hasCustomPhoto =
    Boolean(freelancerForm.avatar) &&
    !String(freelancerForm.avatar).startsWith('/images/freelancers/');
  const previewPortraitUrl = resolveFreelancerPortrait({
    id: currentUser?.freelancerProfile?.id,
    domain: primaryRoleEntry.domain || freelancerForm.domain || currentUser?.freelancerProfile?.domain,
    avatar: freelancerForm.avatar,
  });
  const hasCustomThumbnail =
    Boolean(freelancerForm.thumbnail) &&
    !String(freelancerForm.thumbnail).startsWith('/images/categories/');
  const previewThumbnailUrl = resolveFreelancerThumbnail({
    domain: primaryRoleEntry.domain || freelancerForm.domain || currentUser?.freelancerProfile?.domain,
    thumbnail: freelancerForm.thumbnail,
  });

  const handleStudentIdUploadChange = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setStudentIdUploading(true);
    try {
      const compressed = await compressProfileImageFile(file, {
        maxWidth: 1120,
        maxHeight: 780,
        targetBytes: 160 * 1024,
        maxHardBytes: 220 * 1024,
      });
      const kb = Math.max(1, Math.round(compressed.sizeBytes / 1024));
      setStudentIdMeta({ sizeKB: kb, format: compressed.format });

      if (onUploadStudentId) {
        const previewUrl = await onUploadStudentId(compressed.dataUrl, {
          govtIdType: isUserAccountMode ? freelancerForm.govtIdType || 'Aadhaar' : undefined,
        });
        if (previewUrl) {
          showToast?.(
            isUserAccountMode
              ? `${freelancerForm.govtIdType || 'Government ID'} uploaded securely (${kb} KB ${compressed.format})`
              : `Student ID uploaded securely (${kb} KB ${compressed.format})`
          );
          return;
        }
      }

      setFreelancerForm((p) => ({
        ...p,
        hasStudentId: true,
        studentIdPreviewUrl: compressed.dataUrl,
      }));
      showToast?.(
        isUserAccountMode
          ? `${freelancerForm.govtIdType || 'Government ID'} prepared (${kb} KB ${compressed.format})`
          : `Student ID prepared (${kb} KB ${compressed.format})`
      );
    } catch (err) {
      showToast?.(
        err?.message ||
          (isUserAccountMode ? 'Could not upload Government ID' : 'Could not upload Student ID card')
      );
    } finally {
      setStudentIdUploading(false);
    }
  };

  const handleRemoveStudentIdClick = async () => {
    setStudentIdUploading(true);
    try {
      if (onRemoveStudentId) {
        await onRemoveStudentId();
      } else {
        setFreelancerForm((p) => ({
          ...p,
          hasStudentId: false,
          studentIdPreviewUrl: '',
        }));
      }
      setStudentIdMeta(null);
      showToast?.(isUserAccountMode ? 'Government ID removed' : 'Student ID card removed');
    } catch (err) {
      showToast?.(
        err?.message ||
          (isUserAccountMode ? 'Could not remove Government ID' : 'Could not remove Student ID card')
      );
    } finally {
      setStudentIdUploading(false);
    }
  };

  const handleRoleBannerUploadChange = async (idx, e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setRoleBannerUploadingIdx(idx);
    try {
      const compressed = await compressProfileImageFile(file, {
        maxWidth: 1024,
        maxHeight: 640,
        targetBytes: 130 * 1024,
        maxHardBytes: 175 * 1024,
      });
      const kb = Math.max(1, Math.round(compressed.sizeBytes / 1024));
      setRoleBannerMetaMap((prev) => ({
        ...prev,
        [idx]: { sizeKB: kb, format: compressed.format },
      }));

      if (onUploadFreelancerThumbnail) {
        const uploadedUrl = await onUploadFreelancerThumbnail(compressed.dataUrl, {
          roleScoped: true,
        });
        if (uploadedUrl) {
          updateRoleEntry(idx, { thumbnailUrl: uploadedUrl });
          if (idx === 0) {
            setFreelancerForm((p) => ({ ...p, thumbnail: uploadedUrl }));
          }
          showToast?.(`Role ${idx + 1} banner uploaded (${kb} KB ${compressed.format})`);
          return;
        }
      }

      updateRoleEntry(idx, { thumbnailUrl: compressed.dataUrl });
      showToast?.(`Role ${idx + 1} banner prepared (${kb} KB ${compressed.format})`);
    } catch (err) {
      showToast?.(err?.message || 'Could not upload role banner');
    } finally {
      setRoleBannerUploadingIdx(null);
    }
  };

  const handleRemoveRoleBanner = (idx) => {
    updateRoleEntry(idx, { thumbnailUrl: '' });
    if (idx === 0) {
      setFreelancerForm((p) => ({ ...p, thumbnail: '' }));
    }
    setRoleBannerMetaMap((prev) => {
      const next = { ...prev };
      delete next[idx];
      return next;
    });
    showToast?.(`Role ${idx + 1} reverted to default domain banner`);
  };

  const handlePhotoUploadChange = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setPhotoUploading(true);
    try {
      const compressed = await compressProfileImageFile(file, {
        maxWidth: 720,
        maxHeight: 900,
        targetBytes: 110 * 1024,
        maxHardBytes: 150 * 1024,
      });
      const kb = Math.max(1, Math.round(compressed.sizeBytes / 1024));
      const lowResHint =
        compressed.width && compressed.width < 480
          ? ' · Tip: use a 720px+ photo for crisp display'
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

  const accountTypeLabel = isActiveFreelancer
    ? 'Freelancer'
    : isSavedUser
      ? 'User'
      : isSavedStudent
        ? 'Student'
        : studentForm.isStudent === false
          ? 'User'
          : studentForm.isStudent === true
            ? 'Student'
            : 'Pending Setup';

  return (
    <main className="flex-1 py-8 sm:py-12 px-4 bg-[#f5f6f6]">
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Top Navigation & Account Status Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <BackButton onClick={() => goHome()} label={backLabel} variant="box" />

          <div className="flex flex-wrap items-center gap-2.5">
            <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-md border border-slate-300 bg-white text-xs font-medium text-slate-700">
              <span className="w-1.5 h-1.5 rounded-full bg-[#1f4f4d]" />
              Account: <strong className="font-semibold text-slate-900">{accountTypeLabel}</strong>
            </span>

            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-slate-300 bg-white hover:border-rose-300 hover:bg-rose-50 text-xs font-medium text-rose-700 transition-colors cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              Log Out
            </button>
          </div>
        </div>

        {/* Classic Account Summary Strip */}
        <div className="bg-white border border-slate-200 rounded-md p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            <div className="w-11 h-11 rounded-md bg-slate-100 border border-slate-200 text-slate-700 flex items-center justify-center shrink-0">
              <User className="w-5 h-5" strokeWidth={1.6} />
            </div>
            <div className="min-w-0">
              <h1 className="text-lg sm:text-xl font-bold text-slate-900 tracking-tight inline-flex items-center gap-1.5 break-words">
                <span>{currentUser.name}</span>
                {(currentUser.freelancerProfile?.verificationStatus === 'verified' ||
                  currentUser.isDeveloper ||
                  ['admin', 'co_developer', 'manager', 'ambassador'].includes(currentUser.role)) && (
                  <VerifiedBadge variant={getVerifiedBadgeVariant(currentUser)} />
                )}
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 truncate">
                {currentUser.email}
              </p>
            </div>
          </div>
          <div className="text-xs font-medium">
            {isSavedStudent ? (
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-emerald-50 border border-emerald-200 text-emerald-800 font-medium">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700" />
                Student Account Ready
              </span>
            ) : isSavedUser ? (
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-amber-50 border border-amber-200 text-amber-800 font-medium">
                <CheckCircle2 className="w-3.5 h-3.5 text-amber-700" />
                User Account Ready
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-amber-50 border border-amber-200 text-amber-800 font-medium">
                <AlertCircle className="w-3.5 h-3.5" />
                Complete Step 1 Below
              </span>
            )}
          </div>
        </div>

        {/* SECTION 1: BASIC ACCOUNT / STUDENT VERIFICATION */}
        <section className="bg-white border border-slate-200 rounded-md p-6 sm:p-8">
          <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-slate-200">
            <div>
              <h2 className="text-lg font-bold text-slate-900 tracking-tight">
                Basic Account Information
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 mt-1">
                {studentForm.isStudent === false
                  ? 'Fill in your name, organization, and years of experience.'
                  : 'Complete your college details with admission & passout years so your current year updates automatically.'}
              </p>
            </div>
            {currentUser.studentCompleted && (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-slate-200 bg-slate-50 text-xs font-medium text-slate-700">
                <Check className="w-3.5 h-3.5 text-emerald-700" />
                Saved
              </span>
            )}
          </div>

          <form onSubmit={handleSaveStudentInfo} className="mt-6 space-y-6">
            {/* Automatic Account Type Banner (set during Student / User login) */}
            {studentForm.isStudent !== null ? (
              <div
                className={`p-3.5 sm:p-4 rounded-md border flex items-center justify-between gap-3 ${
                  studentForm.isStudent === false
                    ? 'bg-amber-50/60 border-amber-200'
                    : 'bg-[#f4f8f7] border-[#cde4e1]'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 border ${
                      studentForm.isStudent === false
                        ? 'bg-white border-amber-200 text-amber-700'
                        : 'bg-white border-[#cde4e1] text-[#1f4f4d]'
                    }`}
                  >
                    {studentForm.isStudent === false ? (
                      <User className="w-4 h-4" />
                    ) : (
                      <GraduationCap className="w-4 h-4" />
                    )}
                  </span>
                  <div className="min-w-0">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">
                      Step 1 · Account Type
                    </p>
                    <p className="text-sm font-bold text-slate-900">
                      {studentForm.isStudent === false ? 'User Account' : 'Student Account'}
                    </p>
                  </div>
                </div>
                <span className="text-[11px] font-medium text-slate-600 hidden sm:inline">
                  {studentForm.isStudent === false
                    ? 'Set automatically from User login'
                    : 'Set automatically from Student login'}
                </span>
              </div>
            ) : (
              <div className="space-y-3">
                <p className="text-xs font-semibold text-slate-700">
                  1. Choose Your Account Type
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setStudentForm((p) => ({ ...p, isStudent: true }))}
                    className="p-4 rounded-md border border-slate-300 hover:border-[#1f4f4d] bg-white hover:bg-[#f4f8f7] text-left transition-colors cursor-pointer flex items-center gap-3"
                  >
                    <GraduationCap className="w-5 h-5 text-[#1f4f4d] shrink-0" />
                    <div>
                      <p className="text-sm font-semibold text-slate-900">Student Account</p>
                      <p className="text-xs text-slate-500">College details + Student ID</p>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => setStudentForm((p) => ({ ...p, isStudent: false }))}
                    className="p-4 rounded-md border border-slate-300 hover:border-amber-400 bg-white hover:bg-amber-50/50 text-left transition-colors cursor-pointer flex items-center gap-3"
                  >
                    <User className="w-5 h-5 text-amber-600 shrink-0" />
                    <div>
                      <p className="text-sm font-semibold text-slate-900">User Account</p>
                      <p className="text-xs text-slate-500">Org &amp; experience + Govt ID</p>
                    </div>
                  </button>
                </div>
              </div>
            )}

            {studentForm.isStudent === null && (
              <div className="p-3.5 rounded-md border border-slate-200 bg-slate-50 text-xs sm:text-sm text-slate-600">
                Choose an option above to fill out your account details.
              </div>
            )}

            {/* User path: Name, Organization (default Fyvora Technology) & Years of Experience */}
            {studentForm.isStudent === false && (
              <div className="space-y-5 pt-2 border-t border-[#edf3f2]">
                <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#2f7572]">
                  Step 2 · User Details
                </p>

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
                      Years of Experience <span className="text-[#2f7572]">*</span>
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={60}
                      step={0.5}
                      required
                      value={studentForm.yearsOfExperience}
                      onChange={(e) =>
                        setStudentForm((p) => ({
                          ...p,
                          yearsOfExperience: e.target.value,
                        }))
                      }
                      placeholder="e.g. 0, 2, 5"
                      className={inputBoxClass}
                    />
                    <p className="text-[11px] text-slate-500 mt-1">
                      Shown on your public card as{' '}
                      <span className="font-semibold text-slate-700">
                        {liveExpLabel || 'Fresher'}
                      </span>
                    </p>
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <label className="block text-[12px] font-semibold text-slate-700 tracking-[0.01em]">
                      Organization Name
                    </label>
                    <button
                      type="button"
                      onClick={() =>
                        setStudentForm((p) => ({
                          ...p,
                          organizationName: DEFAULT_USER_ORGANIZATION,
                        }))
                      }
                      className="text-xs font-medium text-[#2f7572] hover:underline cursor-pointer"
                    >
                      Use default ({DEFAULT_USER_ORGANIZATION})
                    </button>
                  </div>
                  <input
                    type="text"
                    value={studentForm.organizationName}
                    onChange={(e) =>
                      setStudentForm((p) => ({
                        ...p,
                        organizationName: e.target.value,
                      }))
                    }
                    placeholder={`Leave blank to use ${DEFAULT_USER_ORGANIZATION}`}
                    className={inputBoxClass}
                  />
                </div>
              </div>
            )}

            {/* Student path: Full college details */}
            {studentForm.isStudent === true && (
              <div className="space-y-5 pt-2 border-t border-[#edf3f2]">
                <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#2f7572]">
                  Step 2 · Student Details
                </p>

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

                {/* Row 3: Branch + Dynamic Admission/Passout Year */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
                  <div className="sm:col-span-1">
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
                      Admission Year <span className="text-[#2f7572]">*</span>
                    </label>
                    <div className="relative">
                      <select
                        required
                        value={studentForm.admissionYear || ''}
                        onChange={(e) => {
                          const nextAdm = e.target.value;
                          setStudentForm((p) => ({
                            ...p,
                            admissionYear: nextAdm,
                            passoutYear:
                              p.passoutYear && Number(p.passoutYear) >= Number(nextAdm)
                                ? p.passoutYear
                                : nextAdm
                                  ? String(Number(nextAdm) + 4)
                                  : '',
                          }));
                        }}
                        className={selectBoxClass}
                      >
                        <option value="">Select year</option>
                        {admissionYearOptions.map((yr) => (
                          <option key={yr} value={yr}>
                            {yr}
                          </option>
                        ))}
                      </select>
                      <ChevronDown className="w-4 h-4 text-slate-400 pointer-events-none absolute right-3 top-1/2 -translate-y-1/2" />
                    </div>
                  </div>

                  <div>
                    <label className={fieldLabelClass}>
                      Passout Year <span className="text-[#2f7572]">*</span>
                    </label>
                    <div className="relative">
                      <select
                        required
                        value={studentForm.passoutYear || ''}
                        onChange={(e) =>
                          setStudentForm((p) => ({
                            ...p,
                            passoutYear: e.target.value,
                          }))
                        }
                        className={selectBoxClass}
                      >
                        <option value="">Select year</option>
                        {passoutYearOptions.map((yr) => (
                          <option key={yr} value={yr}>
                            {yr}
                          </option>
                        ))}
                      </select>
                      <ChevronDown className="w-4 h-4 text-slate-400 pointer-events-none absolute right-3 top-1/2 -translate-y-1/2" />
                    </div>
                  </div>
                </div>

                {liveComputedYear && (
                  <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-md bg-[#f4f8f7] border border-[#cde4e1] text-xs text-[#1f4f4d]">
                    <GraduationCap className="w-3.5 h-3.5 shrink-0" />
                    <span>
                      Current Academic Year (auto-updated):{' '}
                      <strong className="font-semibold">{liveComputedYear}</strong>
                    </span>
                  </div>
                )}
              </div>
            )}

            {studentForm.isStudent !== null && (
              <div className="pt-5 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs text-slate-500">
                  You can use the Store and apply as a freelancer after saving.
                </p>
                <button
                  type="submit"
                  disabled={studentSaving}
                  className={primaryBtnClass}
                >
                  {studentSaving && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>
                    {studentSaving
                      ? 'Saving...'
                      : studentForm.isStudent
                        ? isSavedStudent
                          ? 'Update Student Information'
                          : 'Save Student Information'
                        : isSavedUser
                          ? 'Update User Details'
                          : 'Save User Details'}
                  </span>
                </button>
              </div>
            )}
          </form>
        </section>

        {/* SECTION 2: WANT TO BE A FREELANCER? */}
        <section className="bg-white border border-slate-200 rounded-md p-6 sm:p-8">
          <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-slate-200">
            <div>
              <h2 className="text-lg font-bold text-slate-900 tracking-tight">
                {isActiveFreelancer
                  ? 'Freelancer Profile'
                  : 'Want to be a Freelancer?'}
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 mt-1">
                {isSavedUser
                  ? 'Upload your Government ID (Aadhaar, Voter ID, or Driving Licence), add up to 5 roles, and set prices.'
                  : 'Upload your Student ID, add up to 5 roles, and set individual prices for each service.'}
              </p>
            </div>
            {isActiveFreelancer && (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-slate-200 bg-slate-50 text-slate-700 text-xs font-medium">
                {roleCount} {roleCount === 1 ? 'Role' : 'Roles'} Configured
              </span>
            )}
          </div>

          {!currentUser.studentCompleted ? (
            <div className="mt-5 p-4 rounded-lg border border-[#dceae8] bg-[#fafcfc] flex items-center gap-3 text-xs sm:text-sm text-slate-600">
              <Lock className="w-4 h-4 text-[#2f7572] shrink-0" />
              <span>
                Complete and save your <strong>Basic Account Information</strong> above first to register as a Freelancer.
              </span>
            </div>
          ) : currentUser.freelancerProfile?.verificationStatus === 'pending' ? (
            <div className="mt-6 rounded-md border border-amber-200 bg-amber-50/75 px-5 py-9 sm:py-11 text-center space-y-2.5">
              <div className="w-11 h-11 rounded-md bg-white border border-amber-200 text-amber-600 flex items-center justify-center mx-auto">
                <Clock className="w-5 h-5" />
              </div>
              <h3 className="text-base sm:text-lg font-bold text-slate-900">
                Your account is under verification
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 max-w-md mx-auto leading-relaxed">
                {isSavedUser ? (
                  <>
                    A Fyvora Co-Developer is reviewing your{' '}
                    <strong>{currentUser.govtIdType || 'Government ID'}</strong> and submitted profile details. Once approved, your account will go live with a blue verified badge.
                  </>
                ) : (
                  <>
                    Your Student Ambassador at <strong>{currentUser.college}</strong> is reviewing your Student ID and submitted profile details. Once approved, your account will go live with a green verified badge.
                  </>
                )}
              </p>
            </div>
          ) : (
            <form onSubmit={handleRegisterFreelancer} className="mt-6 space-y-8">
              {/* Freelancer Verification Status Banner (Verified / Rejected) */}
              {currentUser.freelancerProfile && (() => {
                const vStatus = currentUser.freelancerProfile.verificationStatus;
                const vNote = currentUser.freelancerProfile.verificationNote || '';

                if (vStatus === 'verified') {
                  return (
                    <div className="p-4 rounded-md border border-emerald-200 bg-emerald-50/70 flex items-start gap-3">
                      <div className="min-w-0">
                        <h3 className="text-sm sm:text-base font-bold text-emerald-950 inline-flex items-center gap-1.5">
                          <span>Your freelancer account is ready</span>
                          <VerifiedBadge variant={getVerifiedBadgeVariant(currentUser)} />
                        </h3>
                        <p className="text-xs text-emerald-800 mt-0.5">
                          {isSavedUser
                            ? 'Verified by a Fyvora Co-Developer. Your profile is live across Fyvora with a blue verified badge.'
                            : 'Verified by your college Student Ambassador. Your profile is live across Fyvora with a green verified badge.'}
                        </p>
                      </div>
                    </div>
                  );
                }

                if (vStatus === 'rejected') {
                  return (
                    <div className="p-4 rounded-md border border-rose-200 bg-rose-50/85 flex items-start gap-3">
                      <XCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
                      <div className="min-w-0 space-y-1">
                        <h3 className="text-sm sm:text-base font-bold text-rose-900">
                          Verification Rejected — Please Update & Resubmit
                        </h3>
                        <p className="text-xs text-rose-800">
                          {vNote
                            ? `${isSavedUser ? 'Co-Developer' : 'Ambassador'} note: ${vNote}`
                            : isSavedUser
                              ? 'Please double-check your Government ID photo and profile details below, then save again to request re-verification.'
                              : 'Please double-check your Student ID photo and profile details below, then save again to request re-verification.'}
                        </p>
                      </div>
                    </div>
                  );
                }

                return null;
              })()}

              {/* Read-only Identity Ledger (Student: College/Year & Branch · User: Organization/Experience) */}
              <div className="px-4 py-3 rounded-lg bg-[#f6fbfa] border border-[#dfecea] grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <div>
                  <span className="text-slate-500 block">Card Display Name</span>
                  <span className="font-semibold text-slate-900 text-sm">
                    {currentUser.name}
                  </span>
                </div>
                {isSavedUser ? (
                  <>
                    <div>
                      <span className="text-slate-500 block">Organization</span>
                      <span className="font-semibold text-slate-900 text-sm">
                        {liveOrgLabel}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-500 block">Experience</span>
                      <span className="font-semibold text-slate-900 text-sm">
                        {liveExpLabel || 'Fresher'}
                      </span>
                    </div>
                  </>
                ) : (
                  <>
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
                  </>
                )}
              </div>

              {/* STEP 1: UPLOAD VERIFICATION ID (STUDENT ID OR GOVT ID — PRIVATE STORAGE) */}
              <div className="space-y-4">
                <div className="pb-2 border-b border-[#edf3f2] flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">
                      {isSavedUser
                        ? 'Step 1 · Upload Government ID (Aadhaar, Voter ID, or DL)'
                        : 'Step 1 · Upload Student ID Card'}{' '}
                      <span className="text-[#2f7572]">*</span>
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Required before submitting your freelancer profile. Stored privately and never shown publicly on your card.
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#ebf6f5] border border-[#cde4e1] text-[11px] font-semibold text-[#2f7572]">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    Private Verification
                  </span>
                </div>

                {isSavedUser && (
                  <div className="max-w-xs">
                    <label className={fieldLabelClass}>
                      Government ID Type <span className="text-[#2f7572]">*</span>
                    </label>
                    <div className="relative">
                      <select
                        value={freelancerForm.govtIdType || 'Aadhaar'}
                        onChange={(e) =>
                          setFreelancerForm((p) => ({
                            ...p,
                            govtIdType: e.target.value,
                          }))
                        }
                        className={selectBoxClass}
                      >
                        {GOVT_ID_TYPES.map((type) => (
                          <option key={type} value={type}>
                            {type}
                          </option>
                        ))}
                      </select>
                      <ChevronDown className="w-4 h-4 text-slate-400 pointer-events-none absolute right-3 top-1/2 -translate-y-1/2" />
                    </div>
                  </div>
                )}

                <div className="flex flex-col sm:flex-row sm:items-center gap-5 sm:gap-6 p-4 sm:p-5 rounded-xl border border-[#dfecea] bg-[#fafdfd]">
                  <div className="relative w-full sm:w-64 aspect-[16/10] rounded-xl overflow-hidden border border-[#cfe2df] bg-white shadow-sm shrink-0 flex items-center justify-center">
                    {freelancerForm.studentIdPreviewUrl ? (
                      <img
                        src={freelancerForm.studentIdPreviewUrl}
                        alt={isSavedUser ? 'Uploaded Government ID preview' : 'Uploaded Student ID card preview'}
                        className="w-full h-full object-cover object-center"
                      />
                    ) : freelancerForm.hasStudentId ? (
                      <div className="text-center px-4 space-y-1.5">
                        <ShieldCheck className="w-8 h-8 text-[#2f7572] mx-auto" />
                        <p className="text-xs font-semibold text-slate-800">
                          {isSavedUser ? `${freelancerForm.govtIdType || 'Government ID'} on file` : 'Student ID on file'}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          Stored securely in private vault
                        </p>
                      </div>
                    ) : (
                      <div className="text-center px-4 space-y-1.5">
                        <IdCard className="w-8 h-8 text-[#5cbdb9] mx-auto" />
                        <p className="text-xs font-semibold text-slate-700">
                          No ID uploaded yet
                        </p>
                        <p className="text-[11px] text-slate-400">
                          JPG, PNG, or WebP
                        </p>
                      </div>
                    )}

                    {freelancerForm.hasStudentId && (
                      <span className="absolute bottom-2 left-2 px-2.5 py-0.5 rounded-full bg-[#2f7572]/90 backdrop-blur-sm text-[11px] font-semibold text-white">
                        Verified Upload
                      </span>
                    )}
                    {studentIdMeta && (
                      <span className="absolute top-2 right-2 px-2 py-0.5 rounded-full bg-black/60 backdrop-blur-sm text-[10px] font-semibold text-white">
                        {studentIdMeta.sizeKB} KB · {studentIdMeta.format}
                      </span>
                    )}
                  </div>

                  <div className="flex-1 min-w-0 space-y-2.5">
                    <p className="text-xs text-slate-600 leading-relaxed">
                      {isSavedUser
                        ? `Upload a clear photo of your ${freelancerForm.govtIdType || 'Government ID'} (Aadhaar, Voter ID, or Driving Licence). It is auto-compressed (under 160 KB target, max 220 KB) and stored inside a private vault—never shown publicly.`
                        : 'Upload a clear photo of the front of your college/university Student ID card. It is auto-compressed (under 160 KB target, max 220 KB) for readable verification and stored inside a private bucket—never shown publicly.'}
                    </p>
                    <input
                      ref={studentIdInputRef}
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      onChange={handleStudentIdUploadChange}
                      className="hidden"
                      aria-label={isSavedUser ? 'Upload Government ID' : 'Upload Student ID card'}
                    />
                    <div className="flex flex-wrap items-center gap-2.5 pt-1">
                      <button
                        type="button"
                        disabled={studentIdUploading}
                        onClick={() => studentIdInputRef.current?.click()}
                        className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#2f7572] hover:bg-[#245e5b] text-white text-xs sm:text-sm font-semibold transition-colors cursor-pointer disabled:opacity-60"
                      >
                        {studentIdUploading ? (
                          <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                        ) : freelancerForm.hasStudentId ? (
                          <Camera className="w-4 h-4 shrink-0" />
                        ) : (
                          <Upload className="w-4 h-4 shrink-0" />
                        )}
                        <span>
                          {studentIdUploading
                            ? 'Compressing & Uploading...'
                            : freelancerForm.hasStudentId
                              ? isSavedUser
                                ? `Change ${freelancerForm.govtIdType || 'Government ID'}`
                                : 'Change Student ID Card'
                              : isSavedUser
                                ? `Upload ${freelancerForm.govtIdType || 'Government ID'}`
                                : 'Upload Student ID Card'}
                        </span>
                      </button>

                      {freelancerForm.hasStudentId && !isActiveFreelancer && (
                        <button
                          type="button"
                          disabled={studentIdUploading}
                          onClick={handleRemoveStudentIdClick}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#e3d2d6] bg-white hover:bg-rose-50 text-rose-700 text-xs sm:text-sm font-medium transition-colors cursor-pointer disabled:opacity-60"
                        >
                          <Trash2 className="w-3.5 h-3.5 shrink-0" />
                          <span>Remove</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* STEP 2: NUMBER OF ROLES (1..4) + SEPARATE ROLE DETAILS & INDIVIDUAL SERVICE PRICES */}
              <div className="space-y-5">
                <div className="pb-2 border-b border-[#edf3f2]">
                  <h3 className="text-sm font-bold text-slate-900">
                    Step 2 · Choose Number of Roles & Individual Service Prices{' '}
                    <span className="text-[#2f7572]">*</span>
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Pick how many domains you work in (1–4). You&apos;ll fill separate details and set an individual price for each service.
                  </p>
                </div>

                {/* Role Count Selector: 1, 2, 3, 4, 5 */}
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="text-xs font-semibold text-slate-700 mr-1">
                    Number of Roles:
                  </span>
                  {[1, 2, 3, 4, 5].map((n) => {
                    const active = roleCount === n;
                    return (
                      <button
                        key={n}
                        type="button"
                        onClick={() => handleRoleCountChange(n)}
                        aria-pressed={active}
                        className={`px-4 py-2 rounded-lg border text-xs sm:text-sm font-semibold transition-all cursor-pointer tabular-nums ${
                          active
                            ? 'bg-[#2f7572] border-[#2f7572] text-white shadow-sm'
                            : 'bg-white border-[#cfe2df] text-slate-700 hover:border-[#5cbdb9] hover:text-[#2f7572]'
                        }`}
                      >
                        {n} {n === 1 ? 'Role' : 'Roles'}
                      </button>
                    );
                  })}
                </div>

                {/* Separate Role Cards */}
                <div className="space-y-4">
                  {visibleRoleEntries.map((entry, idx) => {
                    const domainOpt = getFreelancerDomainOption(entry.domain);
                    const selectedServices = Array.isArray(entry.services)
                      ? entry.services
                      : [];
                    const rolePrices = selectedServices
                      .map((s) => Number(String(s.price ?? '').replace(/\D/g, '')))
                      .filter((n) => Number.isFinite(n) && n >= 49);
                    const roleMinPrice =
                      rolePrices.length > 0 ? Math.min(...rolePrices) : null;

                    return (
                      <div
                        key={`role-${idx}`}
                        className="rounded-xl border border-[#d6e7e4] bg-[#fafdfd] p-4 sm:p-5 space-y-4"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#e6f0ee]">
                          <div className="flex items-center gap-2">
                            <span className="w-6 h-6 rounded-md bg-[#2f7572] text-white text-xs font-bold flex items-center justify-center tabular-nums">
                              {idx + 1}
                            </span>
                            <h4 className="text-sm font-bold text-slate-900">
                              Role {idx + 1} Details
                              {entry.domain ? ` · ${entry.domain}` : ''}
                            </h4>
                          </div>
                          {roleMinPrice !== null && (
                            <span className="text-xs font-semibold text-[#2f7572] bg-white border border-[#cfe2df] px-2.5 py-0.5 rounded-full tabular-nums">
                              Starting from ₹{roleMinPrice}
                            </span>
                          )}
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          {/* Domain Select */}
                          <div>
                            <label className={fieldLabelClass}>
                              Domain <span className="text-[#2f7572]">*</span>
                            </label>
                            <div className="relative">
                              <select
                                required
                                value={entry.domain || ''}
                                onChange={(e) => {
                                  const nextDomain = e.target.value;
                                  updateRoleEntry(idx, (prev) => ({
                                    ...prev,
                                    domain: nextDomain,
                                    services:
                                      prev.domain === nextDomain
                                        ? prev.services
                                        : [],
                                  }));
                                }}
                                className={selectBoxClass}
                              >
                                <option value="">Select domain...</option>
                                {FREELANCER_DOMAIN_OPTIONS.map((opt) => {
                                  const usedIndex = visibleRoleEntries.findIndex(
                                    (other, oIdx) =>
                                      oIdx !== idx && other.domain === opt.domain
                                  );
                                  const taken = usedIndex >= 0;
                                  return (
                                    <option
                                      key={opt.id}
                                      value={opt.domain}
                                      disabled={taken}
                                    >
                                      {opt.domain}
                                      {taken ? ` (Selected in Role ${usedIndex + 1})` : ''}
                                    </option>
                                  );
                                })}
                              </select>
                              <ChevronDown className="w-4 h-4 text-slate-400 pointer-events-none absolute right-3 top-1/2 -translate-y-1/2" />
                            </div>
                          </div>

                          {/* Role Title Input */}
                          <div>
                            <label className={fieldLabelClass}>
                              Role Title <span className="text-[#2f7572]">*</span>
                            </label>
                            <input
                              type="text"
                              required
                              value={entry.role || ''}
                              onChange={(e) =>
                                updateRoleEntry(idx, { role: e.target.value })
                              }
                              placeholder={
                                domainOpt?.id === 'website-design'
                                  ? 'e.g. Frontend & Portfolio Developer'
                                  : domainOpt?.id === 'video-editing'
                                    ? 'e.g. Reels & Aftermovie Editor'
                                    : domainOpt?.id === 'ai-models'
                                      ? 'e.g. ML & RAG Engineer'
                                      : 'e.g. Brand & Poster Designer'
                              }
                              className={inputBoxClass}
                            />
                          </div>
                        </div>

                        {/* Specialists / Services + Individual Price Inputs */}
                        <div className="space-y-3">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <label className="text-[13px] font-semibold text-slate-700">
                              Services / Specialists{' '}
                              <span className="text-[#2f7572]">*</span>
                            </label>
                            <span className="text-[11px] text-slate-500">
                              Select services below & enter individual price (min ₹49 each)
                            </span>
                          </div>

                          {!domainOpt ? (
                            <div className="px-3.5 py-3 rounded-lg border border-dashed border-[#cfe2df] bg-white text-xs text-slate-400">
                              Select a domain above to choose services and set their prices.
                            </div>
                          ) : (
                            <>
                              <div className="flex flex-wrap gap-2">
                                {domainOpt.specialists.map((specName) => {
                                  const isSelected = selectedServices.some(
                                    (s) => s.name === specName
                                  );
                                  return (
                                    <button
                                      key={specName}
                                      type="button"
                                      onClick={() => toggleRoleService(idx, specName)}
                                      aria-pressed={isSelected}
                                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                                        isSelected
                                          ? 'bg-[#2f7572] border-[#2f7572] text-white'
                                          : 'bg-white border-[#cfe2df] text-slate-700 hover:border-[#5cbdb9] hover:text-[#2f7572]'
                                      }`}
                                    >
                                      {isSelected && <Check className="w-3.5 h-3.5" />}
                                      <span>{specName}</span>
                                    </button>
                                  );
                                })}
                              </div>

                              {selectedServices.length > 0 && (
                                <div className="pt-2 space-y-2">
                                  {selectedServices.map((svc) => (
                                    <div
                                      key={svc.name}
                                      className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 px-3.5 py-2.5 rounded-lg border border-[#dceae8] bg-white"
                                    >
                                      <span className="text-sm font-medium text-slate-800 truncate">
                                        {svc.name}
                                      </span>
                                      <div className="flex items-center gap-2 shrink-0">
                                        <div className="flex h-[38px] rounded-md border border-slate-300/90 bg-[#fafbfb] hover:border-slate-400 hover:bg-white focus-within:bg-white focus-within:border-[#1f4f4d] focus-within:shadow-[0_0_0_3px_rgba(31,79,77,0.09)] shadow-[inset_0_1px_1px_rgba(15,23,42,0.035)] overflow-hidden w-36 transition-all duration-150">
                                          <span className="px-2.5 py-1.5 bg-[#f4f9f8] border-r border-[#dceae8] text-xs font-semibold text-slate-600 select-none">
                                            ₹
                                          </span>
                                          <input
                                            type="number"
                                            min={49}
                                            max={100000}
                                            required
                                            value={svc.price ?? ''}
                                            onChange={(e) =>
                                              updateRoleServicePrice(
                                                idx,
                                                svc.name,
                                                e.target.value
                                              )
                                            }
                                            placeholder="Price"
                                            aria-label={`Price for ${svc.name}`}
                                            className="w-full px-2.5 py-1.5 bg-white text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none tabular-nums"
                                          />
                                        </div>
                                        <button
                                          type="button"
                                          onClick={() => toggleRoleService(idx, svc.name)}
                                          aria-label={`Remove ${svc.name}`}
                                          className="w-8 h-8 rounded-lg border border-[#e5eeee] hover:bg-rose-50 hover:border-rose-200 text-slate-400 hover:text-rose-600 inline-flex items-center justify-center transition-colors cursor-pointer"
                                        >
                                          <X className="w-3.5 h-3.5" />
                                        </button>
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              )}
                            </>
                          )}
                        </div>

                        {/* Optional Role Banner (16:10) */}
                        <div className="pt-2 border-t border-[#e6f0ee] space-y-2.5">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <label className="text-xs font-semibold text-slate-700">
                              Role {idx + 1} Service Banner (16:10 Cover)
                            </label>
                            <span className="text-[11px] text-slate-500">
                              Shown on {entry.domain || `Role ${idx + 1}`} card (crisp WebP, ~130 KB target)
                            </span>
                          </div>

                          <div className="flex flex-col sm:flex-row sm:items-center gap-4 p-3.5 rounded-lg border border-[#dceae8] bg-white">
                            <div className="relative w-full sm:w-48 aspect-[16/10] rounded-lg overflow-hidden border border-[#cfe2df] bg-[#ebf6f5] shrink-0">
                              <img
                                src={resolveFreelancerThumbnail({
                                  domain: entry.domain || 'Graphic Design',
                                  thumbnail: entry.thumbnailUrl,
                                })}
                                alt={`Role ${idx + 1} banner preview`}
                                className="w-full h-full object-cover object-center"
                              />
                              <span className="absolute bottom-1.5 left-1.5 px-2 py-0.5 rounded-full bg-black/55 backdrop-blur-sm text-[10px] font-semibold text-white">
                                {entry.thumbnailUrl ? 'Uploaded' : 'Default'}
                              </span>
                              {roleBannerMetaMap[idx] && (
                                <span className="absolute top-1.5 right-1.5 px-1.5 py-0.5 rounded-full bg-[#2f7572]/90 text-[10px] font-semibold text-white">
                                  {roleBannerMetaMap[idx].sizeKB} KB
                                </span>
                              )}
                            </div>

                            <div className="flex-1 min-w-0 space-y-2">
                              <p className="text-xs text-slate-500 leading-relaxed">
                                Upload a distinct work sample for <strong>{entry.domain || `Role ${idx + 1}`}</strong>. Your single profile picture stays shared across all roles.
                              </p>
                              <input
                                ref={(el) => {
                                  roleBannerInputRefs.current[idx] = el;
                                }}
                                type="file"
                                accept="image/png,image/jpeg,image/webp"
                                onChange={(e) => handleRoleBannerUploadChange(idx, e)}
                                className="hidden"
                                aria-label={`Upload banner for Role ${idx + 1}`}
                              />
                              <div className="flex flex-wrap items-center gap-2">
                                <button
                                  type="button"
                                  disabled={roleBannerUploadingIdx === idx}
                                  onClick={() => roleBannerInputRefs.current[idx]?.click()}
                                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#2f7572] hover:bg-[#245e5b] text-white text-xs font-semibold transition-colors cursor-pointer disabled:opacity-60"
                                >
                                  {roleBannerUploadingIdx === idx ? (
                                    <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                                  ) : entry.thumbnailUrl ? (
                                    <Camera className="w-3.5 h-3.5 shrink-0" />
                                  ) : (
                                    <Upload className="w-3.5 h-3.5 shrink-0" />
                                  )}
                                  <span>
                                    {roleBannerUploadingIdx === idx
                                      ? 'Uploading...'
                                      : entry.thumbnailUrl
                                        ? 'Change Banner'
                                        : 'Upload Banner'}
                                  </span>
                                </button>
                                {entry.thumbnailUrl && (
                                  <button
                                    type="button"
                                    disabled={roleBannerUploadingIdx === idx}
                                    onClick={() => handleRemoveRoleBanner(idx)}
                                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#e3d2d6] bg-white hover:bg-rose-50 text-rose-700 text-xs font-medium transition-colors cursor-pointer disabled:opacity-60"
                                  >
                                    <Trash2 className="w-3.5 h-3.5 shrink-0" />
                                    <span>Remove</span>
                                  </button>
                                )}
                              </div>
                            </div>
                          </div>
                        </div>

                        {/* Optional Role Focus Note */}
                        <div>
                          <label className="block text-xs font-semibold text-slate-600 mb-1">
                            Short Note for Role {idx + 1} (Optional)
                          </label>
                          <input
                            type="text"
                            maxLength={240}
                            value={entry.bio || ''}
                            onChange={(e) =>
                              updateRoleEntry(idx, { bio: e.target.value })
                            }
                            placeholder="e.g. Fast turnaround on event posters and ATS resumes"
                            className={inputBoxClass}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* STEP 3: ONE SHARED PROFILE PICTURE & LIVE PER-ROLE CARD PREVIEW */}
              <div className="space-y-4">
                <div className="pb-2 border-b border-[#edf3f2]">
                  <h3 className="text-sm font-bold text-slate-900">
                    Step 3 · Profile Picture (Shared Across All Roles)
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    One portrait photo is used across every role card and your homepage card. Each role uses its own banner uploaded in Step 2 above.
                  </p>
                </div>

                {/* Single Profile Picture Upload */}
                <div className="flex flex-col sm:flex-row sm:items-center gap-5 sm:gap-6 p-4 sm:p-5 rounded-xl border border-[#dfecea] bg-[#fafdfd]">
                  <div className="relative w-40 sm:w-44 aspect-[4/5] mx-auto sm:mx-0 rounded-xl overflow-hidden border border-[#cfe2df] bg-[#ebf6f5] shadow-sm shrink-0">
                    <img
                      src={previewPortraitUrl}
                      alt={`${currentUser.name} portrait preview`}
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
                      Profile Picture (Portrait)
                    </p>
                    <p className="text-xs text-slate-500 leading-relaxed">
                      Shown as your portrait card on the Homepage and as the circular avatar beside your name inside every Custom Service page (crisp WebP, ~110 KB target).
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

                {/* Live Demo Preview (Switchable across all configured roles!) */}
                {(() => {
                  const safePreviewIdx = Math.min(previewRoleIdx, Math.max(0, visibleRoleEntries.length - 1));
                  const previewRoleEntry = visibleRoleEntries[safePreviewIdx] || primaryRoleEntry;
                  const previewDomainOpt = getFreelancerDomainOption(previewRoleEntry.domain);
                  const previewCardThumb = resolveFreelancerThumbnail({
                    domain: previewRoleEntry.domain || 'Graphic Design',
                    thumbnail: previewRoleEntry.thumbnailUrl || '',
                  });
                  return (
                    <div className="p-4 sm:p-5 rounded-xl border border-dashed border-[#bcd7d3] bg-[#f7fbfa] space-y-3.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <p className="text-xs font-bold text-slate-900">
                            Live Card Preview (Custom Services Page)
                          </p>
                          <p className="text-[11px] text-slate-500">
                            Each role shows its own uploaded banner, title, services & lowest price.
                          </p>
                        </div>
                        <span className="text-[11px] font-medium text-[#2f7572] bg-white border border-[#dceae8] px-2.5 py-0.5 rounded-full">
                          Demo Preview
                        </span>
                      </div>

                      {visibleRoleEntries.length > 1 && (
                        <div className="flex flex-wrap gap-1.5">
                          {visibleRoleEntries.map((r, rIdx) => (
                            <button
                              key={`prev-tab-${rIdx}`}
                              type="button"
                              onClick={() => setPreviewRoleIdx(rIdx)}
                              className={`px-3 py-1 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${
                                safePreviewIdx === rIdx
                                  ? 'bg-[#2f7572] border-[#2f7572] text-white'
                                  : 'bg-white border-[#cfe2df] text-slate-600 hover:border-[#5cbdb9]'
                              }`}
                            >
                              Role {rIdx + 1}
                              {r.domain ? ` · ${r.domain}` : ''}
                            </button>
                          ))}
                        </div>
                      )}

                      <div className="max-w-xs mx-auto sm:mx-0">
                        <FreelancerCard
                          variant="extended"
                          isPreview
                          activeCategoryId={previewDomainOpt?.id || ''}
                          freelancer={{
                            id: currentUser?.freelancerProfile?.id || 'preview',
                            isStudent: !isSavedUser,
                            name: currentUser.name || 'Your Name',
                            college: isSavedUser
                              ? liveOrgLabel
                              : currentUser.college || 'Your College',
                            organizationName: isSavedUser ? liveOrgLabel : '',
                            experienceLabel: isSavedUser ? liveExpLabel || 'Fresher' : '',
                            branch: isSavedUser
                              ? liveExpLabel || 'Fresher'
                              : currentUser.yearBranch || '',
                            role: previewRoleEntry.role || 'Your Role Title',
                            domain: previewRoleEntry.domain || 'Graphic Design',
                            roleEntries: visibleRoleEntries.map((r) => ({
                              domain: r.domain,
                              categoryId: getFreelancerDomainOption(r.domain)?.id || '',
                              role: r.role || 'Your Role Title',
                              thumbnailUrl: r.thumbnailUrl || '',
                              services: (r.services || []).map((s) => ({
                                name: s.name,
                                price: Number(String(s.price ?? '').replace(/\D/g, '')) || 99,
                              })),
                            })),
                            specialistIn:
                              (previewRoleEntry.services || []).length > 0
                                ? previewRoleEntry.services.map((s) => s.name).join(', ')
                                : 'Select services in Step 2 above',
                            avatar: previewPortraitUrl,
                            thumbnail: previewCardThumb,
                            thumbnailUrl: previewCardThumb,
                            status: 'On Campus',
                            rating: currentUser?.freelancerProfile?.rating || 5.0,
                            lowestProjectCost: computedGlobalStartingPrice,
                          }}
                        />
                      </div>
                    </div>
                  );
                })()}
              </div>

              {/* STEP 4: AVAILABILITY, ABOUT, LINKS, SKILLS & ACHIEVEMENTS */}
              <div className="space-y-6">
                <div className="pb-2 border-b border-[#edf3f2]">
                  <h3 className="text-sm font-bold text-slate-900">
                    Step 4 · Availability, About & Portfolio Links
                  </h3>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <label className={fieldLabelClass}>Campus Status</label>
                    <div className="w-full px-3.5 py-2.5 rounded-lg border border-[#dceae8] bg-[#f4fbfa] text-sm font-semibold text-[#2f7572] flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
                      <span>On Campus</span>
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

                <div>
                  <label className={fieldLabelClass}>
                    Overall Bio / Description{' '}
                    <span className="text-[#2f7572]">*</span>
                  </label>
                  <textarea
                    rows={3}
                    required
                    value={freelancerForm.bio}
                    onChange={(e) =>
                      setFreelancerForm((p) => ({ ...p, bio: e.target.value }))
                    }
                    placeholder="Write briefly about your past projects, tools you use, and how students can work with you..."
                    className={`${textareaBoxClass} resize-y`}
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

                {/* Skills */}
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#edf3f2] mb-3.5">
                    <h4 className="text-sm font-bold text-slate-900">Skills</h4>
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
                          className="flex h-[42px] rounded-md border border-slate-300/90 bg-[#fafbfb] hover:border-slate-400 hover:bg-white focus-within:bg-white focus-within:border-[#1f4f4d] focus-within:shadow-[0_0_0_3px_rgba(31,79,77,0.09)] shadow-[inset_0_1px_1px_rgba(15,23,42,0.035)] transition-all duration-150 overflow-hidden"
                        >
                          <span className="px-2.5 inline-flex items-center bg-slate-100/90 border-r border-slate-200 text-xs font-semibold text-slate-500 tabular-nums select-none shrink-0">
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
                            placeholder={isReq ? 'Required skill *' : 'Optional skill'}
                            className="w-full px-3 bg-transparent text-sm text-slate-900 placeholder:text-slate-400/90 focus:outline-none"
                          />
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Work Experience (multiple entries supported) */}
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-200 mb-3.5">
                    <div>
                      <h4 className="text-sm font-bold text-slate-900">
                        Work Experience
                      </h4>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Add any internships or jobs (optional — you can add multiple entries).
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={(freelancerForm.workExperiences || []).length >= 10}
                      onClick={() =>
                        setFreelancerForm((p) => ({
                          ...p,
                          workExperiences: [
                            ...(Array.isArray(p.workExperiences) ? p.workExperiences : []),
                            {
                              positionType: 'Internship',
                              role: '',
                              company: '',
                              startDate: '',
                              endDate: '',
                              isCurrent: false,
                            },
                          ],
                        }))
                      }
                      className="px-3 py-1.5 rounded-md border border-slate-300 hover:border-[#1f4f4d] bg-white hover:bg-[#f4f8f7] text-xs font-semibold text-slate-800 hover:text-[#1f4f4d] inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add Work Experience</span>
                    </button>
                  </div>

                  {(!Array.isArray(freelancerForm.workExperiences) ||
                    freelancerForm.workExperiences.length === 0) ? (
                    <div className="rounded-md border border-dashed border-slate-300 bg-[#fafbfb] px-4 py-6 text-center space-y-1.5">
                      <Briefcase className="w-5 h-5 text-slate-400 mx-auto" />
                      <p className="text-xs font-medium text-slate-600">
                        No work experience added yet
                      </p>
                      <p className="text-[11px] text-slate-500">
                        Click &ldquo;Add Work Experience&rdquo; above if you have completed or ongoing internships or jobs.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {freelancerForm.workExperiences.map((exp, idx) => (
                        <div
                          key={`exp-${idx}`}
                          className="rounded-md border border-slate-200 bg-[#fafbfb] p-4 space-y-3.5"
                        >
                          <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-200">
                            <span className="text-xs font-semibold text-slate-700">
                              Experience {idx + 1}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                setFreelancerForm((p) => ({
                                  ...p,
                                  workExperiences: (p.workExperiences || []).filter(
                                    (_, i) => i !== idx
                                  ),
                                }))
                              }
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-rose-200 bg-white hover:bg-rose-50 text-[11px] font-medium text-rose-700 transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-3 h-3" />
                              <span>Remove</span>
                            </button>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                            <div>
                              <label className={fieldLabelClass}>
                                Position <span className="text-[#1f4f4d]">*</span>
                              </label>
                              <div className="relative">
                                <select
                                  value={exp.positionType === 'Job' ? 'Job' : 'Internship'}
                                  onChange={(e) =>
                                    setFreelancerForm((p) => {
                                      const next = [...(p.workExperiences || [])];
                                      next[idx] = {
                                        ...next[idx],
                                        positionType: e.target.value,
                                      };
                                      return { ...p, workExperiences: next };
                                    })
                                  }
                                  className={selectBoxClass}
                                >
                                  <option value="Internship">Internship</option>
                                  <option value="Job">Job</option>
                                </select>
                                <ChevronDown className="w-4 h-4 text-slate-400 pointer-events-none absolute right-3 top-1/2 -translate-y-1/2" />
                              </div>
                            </div>

                            <div>
                              <label className={fieldLabelClass}>
                                Role <span className="text-[#1f4f4d]">*</span>
                              </label>
                              <input
                                type="text"
                                required
                                value={exp.role || ''}
                                onChange={(e) =>
                                  setFreelancerForm((p) => {
                                    const next = [...(p.workExperiences || [])];
                                    next[idx] = { ...next[idx], role: e.target.value };
                                    return { ...p, workExperiences: next };
                                  })
                                }
                                placeholder="e.g. Frontend Developer Intern"
                                className={inputBoxClass}
                              />
                            </div>

                            <div>
                              <label className={fieldLabelClass}>
                                Company / Org (Optional)
                              </label>
                              <input
                                type="text"
                                value={exp.company || ''}
                                onChange={(e) =>
                                  setFreelancerForm((p) => {
                                    const next = [...(p.workExperiences || [])];
                                    next[idx] = { ...next[idx], company: e.target.value };
                                    return { ...p, workExperiences: next };
                                  })
                                }
                                placeholder="e.g. Tech Studio"
                                className={inputBoxClass}
                              />
                            </div>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 items-end">
                            <div>
                              <label className={fieldLabelClass}>
                                Start Date <span className="text-[#1f4f4d]">*</span>
                              </label>
                              <input
                                type="month"
                                required
                                value={exp.startDate || ''}
                                onChange={(e) =>
                                  setFreelancerForm((p) => {
                                    const next = [...(p.workExperiences || [])];
                                    next[idx] = { ...next[idx], startDate: e.target.value };
                                    return { ...p, workExperiences: next };
                                  })
                                }
                                className={inputBoxClass}
                              />
                            </div>

                            <div>
                              <div className="flex items-center justify-between gap-2 mb-1.5">
                                <label className="text-[12px] font-semibold text-slate-700 tracking-[0.01em]">
                                  End Date{' '}
                                  {!exp.isCurrent && (
                                    <span className="text-[#1f4f4d]">*</span>
                                  )}
                                </label>
                                <label className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 cursor-pointer select-none">
                                  <input
                                    type="checkbox"
                                    checked={Boolean(exp.isCurrent)}
                                    onChange={(e) =>
                                      setFreelancerForm((p) => {
                                        const next = [...(p.workExperiences || [])];
                                        next[idx] = {
                                          ...next[idx],
                                          isCurrent: e.target.checked,
                                          endDate: e.target.checked
                                            ? ''
                                            : next[idx].endDate || '',
                                        };
                                        return { ...p, workExperiences: next };
                                      })
                                    }
                                    className="w-3.5 h-3.5 rounded border-slate-300 text-[#1f4f4d] focus:ring-[#1f4f4d] cursor-pointer"
                                  />
                                  <span>Present</span>
                                </label>
                              </div>
                              <input
                                type="month"
                                required={!exp.isCurrent}
                                disabled={Boolean(exp.isCurrent)}
                                value={exp.isCurrent ? '' : exp.endDate || ''}
                                onChange={(e) =>
                                  setFreelancerForm((p) => {
                                    const next = [...(p.workExperiences || [])];
                                    next[idx] = { ...next[idx], endDate: e.target.value };
                                    return { ...p, workExperiences: next };
                                  })
                                }
                                placeholder={exp.isCurrent ? 'Present' : ''}
                                className={`${inputBoxClass} disabled:bg-slate-100 disabled:text-slate-400 disabled:cursor-not-allowed`}
                              />
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div className="pt-5 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs text-slate-500">
                  {!freelancerForm.hasStudentId
                    ? isSavedUser
                      ? `Upload your ${freelancerForm.govtIdType || 'Government ID'} in Step 1 above before submitting.`
                      : 'Upload your Student ID card in Step 1 above before submitting.'
                    : currentUser.freelancerProfile?.verificationStatus === 'verified'
                      ? `Updates reflect across all ${roleCount} selected ${roleCount === 1 ? 'domain' : 'domains'}.`
                      : isSavedUser
                        ? `Submitted to a Fyvora Co-Developer for verification (${roleCount} ${roleCount === 1 ? 'domain' : 'domains'}).`
                        : `Submitted to your college Student Ambassador for verification (${roleCount} ${roleCount === 1 ? 'domain' : 'domains'}).`}
                </p>
                <button
                  type="submit"
                  disabled={
                    freelancerSaving ||
                    photoUploading ||
                    roleBannerUploadingIdx !== null ||
                    studentIdUploading
                  }
                  className={primaryBtnClass}
                >
                  {freelancerSaving && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>
                    {freelancerSaving
                      ? isActiveFreelancer
                        ? 'Updating...'
                        : 'Submitting...'
                      : isActiveFreelancer
                        ? 'Update Freelancer Profile'
                        : 'Submit for Verification'}
                  </span>
                </button>
              </div>
            </form>
          )}
        </section>

        {/* Classic Account Password Section */}
        {currentUser.authSource === 'backend' && (
          <section className="bg-white border border-slate-200 rounded-md px-5 py-5 sm:px-6 flex flex-wrap items-center justify-between gap-4">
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
              <span className="inline-flex items-center px-3 py-1 rounded-md border border-slate-200 bg-slate-50 text-xs font-medium text-slate-700">
                Active
              </span>
            ) : (
              <button
                type="button"
                onClick={() => openSetPasswordModal?.()}
                className={primaryBtnClass}
              >
                Set Password
              </button>
            )}
          </section>
        )}

        {/* Classic Account Deletion Section (Bottom of Manage Your Account) */}
        <section className="bg-white border border-rose-200 rounded-md px-5 py-5 sm:px-6 space-y-4">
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
                  : isActiveFreelancer
                    ? 'Permanently delete your entire Fyvora account from the database — including your freelancer profile, Student ID, uploaded images, ratings, reviews, feedback, cart, wishlist, and login credentials. This action cannot be undone.'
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
                  className="w-full sm:w-56 h-[40px] px-3.5 rounded-md border border-rose-300/90 bg-[#fffdfd] text-sm text-slate-900 placeholder:text-slate-400 shadow-[inset_0_1px_1px_rgba(15,23,42,0.03)] hover:border-rose-400 focus:bg-white focus:outline-none focus:border-rose-500 focus:shadow-[0_0_0_3px_rgba(225,29,72,0.09)] transition-all duration-150"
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
