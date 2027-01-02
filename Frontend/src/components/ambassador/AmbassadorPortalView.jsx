'use client';

import React, { useEffect, useState } from 'react';
import {
  Briefcase,
  CheckCircle2,
  Clock,
  ExternalLink,
  GraduationCap,
  IdCard,
  Loader2,
  LogOut,
  Mail,
  ShieldCheck,
  X,
  XCircle,
} from 'lucide-react';
import BackButton from '@/components/common/BackButton';
import VerifiedBadge, { getVerifiedBadgeVariant } from '@/components/common/VerifiedBadge';
import { apiRequest } from '@/lib/apiClient';
import {
  formatWorkExperiencePeriod,
  resolveFreelancerPortrait,
  resolveFreelancerThumbnail,
} from '@/utils/freelancer';

const STATUS_BADGE = {
  pending: {
    label: 'Under Verification',
    cls: 'bg-amber-50 border-amber-200 text-amber-800',
    icon: Clock,
  },
  verified: {
    label: 'Verified',
    cls: 'bg-emerald-50 border-emerald-200 text-emerald-800',
    icon: CheckCircle2,
  },
  rejected: {
    label: 'Rejected',
    cls: 'bg-rose-50 border-rose-200 text-rose-800',
    icon: XCircle,
  },
};

export default function AmbassadorPortalView({
  currentUser,
  showToast,
  onLogout,
  goBack,
}) {
  const [filterStatus, setFilterStatus] = useState('pending');
  const [loading, setLoading] = useState(true);
  const [applications, setApplications] = useState([]);
  const [counts, setCounts] = useState({ total: 0, pending: 0, verified: 0, rejected: 0 });
  const [collegeName, setCollegeName] = useState(currentUser?.ambassadorCollege || '');

  const [selectedId, setSelectedId] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detail, setDetail] = useState(null);
  const [rejectNote, setRejectNote] = useState('');
  const [rejectMode, setRejectMode] = useState(false);
  const [reviewing, setReviewing] = useState(false);

  const loadApplications = async (status = filterStatus) => {
    setLoading(true);
    try {
      const res = await apiRequest(
        `/ambassadors/applications?status=${encodeURIComponent(status)}`
      );
      setCollegeName(res?.data?.college || currentUser?.ambassadorCollege || '');
      setCounts(
        res?.data?.counts || { total: 0, pending: 0, verified: 0, rejected: 0 }
      );
      setApplications(
        Array.isArray(res?.data?.applications) ? res.data.applications : []
      );
    } catch (err) {
      showToast?.(err?.message || 'Could not load freelancer applications.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadApplications(filterStatus);
  }, [filterStatus]);

  const openApplicationDetail = async (freelancerId) => {
    setSelectedId(freelancerId);
    setDetail(null);
    setRejectMode(false);
    setRejectNote('');
    setDetailLoading(true);
    try {
      const res = await apiRequest(
        `/ambassadors/applications/${encodeURIComponent(freelancerId)}`
      );
      setDetail(res?.data?.application || null);
      setRejectNote(res?.data?.application?.verificationNote || '');
    } catch (err) {
      showToast?.(err?.message || 'Could not load application details.');
      setSelectedId(null);
    } finally {
      setDetailLoading(false);
    }
  };

  const closeDetailModal = () => {
    if (reviewing) return;
    setSelectedId(null);
    setDetail(null);
    setRejectMode(false);
    setRejectNote('');
  };

  const submitReview = async (action) => {
    if (!detail?.id) return;
    setReviewing(true);
    try {
      const res = await apiRequest(
        `/ambassadors/applications/${encodeURIComponent(detail.id)}/review`,
        {
          method: 'PATCH',
          body: {
            action,
            note: action === 'reject' ? rejectNote.trim() : '',
          },
        }
      );
      const updated = res?.data?.application;
      if (updated) {
        setDetail(updated);
      }
      setRejectMode(false);
      showToast?.(
        res?.message ||
          (action === 'verify'
            ? 'Freelancer verified successfully!'
            : 'Freelancer application rejected.')
      );
      await loadApplications(filterStatus);
    } catch (err) {
      showToast?.(err?.message || 'Could not update verification status.');
    } finally {
      setReviewing(false);
    }
  };

  const tabs = [
    { id: 'pending', label: 'Pending', count: counts.pending },
    { id: 'verified', label: 'Verified', count: counts.verified },
    { id: 'rejected', label: 'Rejected', count: counts.rejected },
    { id: 'all', label: 'All', count: counts.total },
  ];

  const detailRoleEntries =
    detail && Array.isArray(detail.roleEntries) && detail.roleEntries.length > 0
      ? detail.roleEntries
      : detail
        ? [
            {
              domain: detail.domain,
              role: detail.role,
              thumbnailUrl: detail.thumbnailUrl || detail.thumbnail || '',
              services: (detail.customCoreSkills || []).map((name) => ({
                name,
                price: detail.lowestProjectCost || 99,
              })),
            },
          ]
        : [];

  return (
    <main className="flex-1 bg-[#f7faf9] pb-16">
      {/* Classic Header Banner */}
      <div className="bg-white border-b border-[#e5eeee]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div className="flex flex-wrap items-center gap-2.5">
              {goBack && <BackButton onClick={goBack} label="Back to Home" variant="box" />}
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#ebf6f5] border border-[#cde4e1] text-[11px] font-semibold uppercase tracking-[0.14em] text-[#2f7572]">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Student Ambassador Portal</span>
              </span>
            </div>

            {onLogout && (
              <button
                type="button"
                onClick={onLogout}
                className="px-3.5 py-1.5 rounded-lg border border-[#ebd2d6] bg-white hover:bg-rose-50 text-rose-700 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Log Out</span>
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#5cbdb9]">
                FYVORA · Freelancer Verification
              </p>
              <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 mt-0.5">
                Verify Campus Freelancers
              </h1>
              <p className="text-xs sm:text-sm text-slate-600 mt-1 inline-flex items-center gap-1.5 flex-wrap">
                <GraduationCap className="w-4 h-4 text-[#2f7572] shrink-0" />
                <span className="font-semibold text-slate-800">{collegeName}</span>
                <span className="text-slate-400">·</span>
                <span>Ambassador: {currentUser?.name}</span>
                <VerifiedBadge variant="staff" size="xs" title="Verified Student Ambassador" />
              </p>
            </div>
          </div>

          {/* Summary Stat Strip */}
          <div className="mt-6 grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              { label: 'Pending Review', value: counts.pending, cls: 'text-amber-700' },
              { label: 'Verified', value: counts.verified, cls: 'text-emerald-700' },
              { label: 'Rejected', value: counts.rejected, cls: 'text-rose-700' },
              { label: 'Total Submissions', value: counts.total, cls: 'text-slate-900' },
            ].map((stat) => (
              <div
                key={stat.label}
                className="rounded-xl border border-[#e5eeee] bg-[#fafdfd] px-4 py-3"
              >
                <p className="text-[11px] font-medium uppercase tracking-wider text-slate-500">
                  {stat.label}
                </p>
                <p className={`text-xl font-bold tabular-nums mt-0.5 ${stat.cls}`}>
                  {stat.value}
                </p>
              </div>
            ))}
          </div>

          {/* Status Filter Tabs */}
          <div className="mt-6 flex flex-wrap gap-2">
            {tabs.map((tab) => {
              const active = filterStatus === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilterStatus(tab.id)}
                  className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold inline-flex items-center gap-2 border transition-all cursor-pointer ${
                    active
                      ? 'bg-[#2f7572] border-[#2f7572] text-white shadow-sm'
                      : 'bg-white border-[#dceae8] text-slate-700 hover:border-[#5cbdb9] hover:text-[#2f7572]'
                  }`}
                >
                  <span>{tab.label}</span>
                  <span
                    className={`px-1.5 py-0.5 rounded-full text-[11px] tabular-nums ${
                      active
                        ? 'bg-white/20 text-white'
                        : 'bg-[#ebf6f5] text-[#2f7572]'
                    }`}
                  >
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Small Compact Freelancer Application Cards Grid */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 mt-8">
        {loading ? (
          <div className="py-20 flex flex-col items-center justify-center gap-2 text-slate-500 text-sm">
            <Loader2 className="w-6 h-6 animate-spin text-[#2f7572]" />
            <span>Loading freelancer submissions...</span>
          </div>
        ) : applications.length === 0 ? (
          <div className="rounded-2xl border border-[#dceae8] bg-white py-16 px-6 text-center space-y-2">
            <ShieldCheck className="w-10 h-10 text-[#5cbdb9] mx-auto" />
            <h2 className="text-base font-bold text-slate-900">
              No {filterStatus === 'all' ? '' : filterStatus} submissions yet
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 max-w-md mx-auto">
              Whenever a student from <strong>{collegeName}</strong> submits a freelancer profile, it will appear right here for verification.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {applications.map((app) => {
              const statusMeta =
                STATUS_BADGE[app.verificationStatus] || STATUS_BADGE.pending;
              const StatusIcon = statusMeta.icon;
              const avatarSrc = resolveFreelancerPortrait(app);

              return (
                <button
                  key={app.id}
                  type="button"
                  onClick={() => openApplicationDetail(app.id)}
                  className="group text-left rounded-2xl border border-[#dceae8] hover:border-[#5cbdb9] bg-white p-4 shadow-[0_6px_20px_-14px_rgba(15,23,42,0.16)] hover:shadow-[0_14px_30px_-14px_rgba(47,117,114,0.28)] hover:-translate-y-0.5 transition-all duration-200 cursor-pointer flex flex-col gap-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <img
                        src={avatarSrc}
                        alt={app.name}
                        className="w-12 h-12 rounded-full object-cover object-top border border-[#cfe2df] shrink-0 bg-[#ebf6f5]"
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <h3 className="text-sm font-bold text-slate-900 truncate group-hover:text-[#2f7572] transition-colors">
                            {app.name}
                          </h3>
                          {app.isVerified && <VerifiedBadge variant={getVerifiedBadgeVariant(app)} />}
                        </div>
                        <p className="text-xs font-medium text-[#2f7572] truncate">
                          {app.role}
                        </p>
                        <p className="text-[11px] text-slate-500 truncate">
                          {app.branch || app.stream || collegeName}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t border-[#edf3f2]">
                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full border text-[11px] font-semibold ${statusMeta.cls}`}
                    >
                      <StatusIcon className="w-3 h-3 shrink-0" />
                      <span>{statusMeta.label}</span>
                    </span>

                    <div className="flex items-center gap-2 text-[11px] text-slate-500">
                      <span className="font-semibold text-slate-800 tabular-nums">
                        {app.roleCount || 1} {(app.roleCount || 1) === 1 ? 'Role' : 'Roles'}
                      </span>
                      <span>·</span>
                      <span className="font-semibold text-slate-800 tabular-nums">
                        From ₹{app.lowestProjectCost || 99}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-0.5">
                    <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-600">
                      <IdCard className="w-3.5 h-3.5 text-[#1f4f4d]" />
                      <span>{app.hasStudentId ? 'ID Card Attached' : 'No ID Attached'}</span>
                    </span>
                    <span className="px-3 py-1.5 rounded-md bg-[#1f4f4d] group-hover:bg-[#173d3b] border border-[#183d3b] text-white text-[11px] font-medium shadow-[inset_0_1px_0_rgba(255,255,255,0.12),0_1px_2px_rgba(15,23,42,0.16)] inline-flex items-center gap-1 transition-colors shrink-0">
                      <span>Inspect & Verify</span>
                      <span className="group-hover:translate-x-0.5 transition-transform" aria-hidden="true">→</span>
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Full Details Verification Modal */}
      {selectedId && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-900/50 backdrop-blur-[2px]"
          onClick={closeDetailModal}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-3xl max-h-[90vh] flex flex-col rounded-2xl bg-white border border-[#dceae8] shadow-2xl overflow-hidden"
          >
            {/* Modal Header */}
            <div className="px-5 sm:px-6 py-4 border-b border-[#edf3f2] flex items-center justify-between gap-3 bg-[#fafdfd] shrink-0">
              <div className="min-w-0">
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#2f7572]">
                  Freelancer Verification Review
                </p>
                <h2 className="text-base sm:text-lg font-bold text-slate-900 truncate flex items-center gap-1.5">
                  <span>{detail?.name || 'Loading application...'}</span>
                  {detail?.isVerified && <VerifiedBadge variant={getVerifiedBadgeVariant(detail)} />}
                </h2>
              </div>
              <button
                type="button"
                onClick={closeDetailModal}
                aria-label="Close review modal"
                className="p-2 rounded-full hover:bg-[#ebf6f5] text-slate-500 hover:text-slate-900 cursor-pointer shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-6">
              {detailLoading || !detail ? (
                <div className="py-16 flex flex-col items-center justify-center gap-2 text-slate-500 text-sm">
                  <Loader2 className="w-6 h-6 animate-spin text-[#2f7572]" />
                  <span>Loading full application & Student ID...</span>
                </div>
              ) : (
                <>
                  {/* Student Identity + Private Student ID Card */}
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-5 items-start">
                    <div className="sm:col-span-5 space-y-2">
                      <p className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                        <IdCard className="w-3.5 h-3.5 text-[#2f7572]" />
                        <span>Uploaded Student ID Card</span>
                      </p>
                      <div className="rounded-xl border border-[#cfe2df] bg-[#f4fbfa] overflow-hidden aspect-[16/10] flex items-center justify-center">
                        {detail.studentIdPreviewUrl ? (
                          <a
                            href={detail.studentIdPreviewUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="block w-full h-full relative group"
                          >
                            <img
                              src={detail.studentIdPreviewUrl}
                              alt={`${detail.name} Student ID card`}
                              className="w-full h-full object-contain bg-white"
                            />
                            <span className="absolute bottom-2 right-2 px-2 py-1 rounded-md bg-black/65 text-white text-[10px] font-semibold inline-flex items-center gap-1 opacity-90 group-hover:opacity-100">
                              <ExternalLink className="w-3 h-3" />
                              Open Full Size
                            </span>
                          </a>
                        ) : (
                          <span className="text-xs text-slate-400 px-4 text-center">
                            No Student ID preview available
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="sm:col-span-7 space-y-3">
                      <div className="flex items-center gap-3">
                        <img
                          src={resolveFreelancerPortrait(detail)}
                          alt={detail.name}
                          className="w-16 h-16 rounded-full object-cover object-top border border-[#cfe2df] shrink-0"
                        />
                        <div className="min-w-0">
                          <p className="text-base font-bold text-slate-900 truncate flex items-center gap-1.5">
                            <span>{detail.name}</span>
                            {detail.isVerified && <VerifiedBadge variant={getVerifiedBadgeVariant(detail)} />}
                          </p>
                          <p className="text-xs text-slate-600 inline-flex items-center gap-1 truncate">
                            <Mail className="w-3 h-3 text-[#2f7572]" />
                            <span>{detail.email}</span>
                          </p>
                          <p className="text-xs font-semibold text-[#2f7572] mt-0.5">
                            {detail.college}
                          </p>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-2.5 text-xs">
                        <div className="rounded-lg bg-[#f7faf9] border border-[#e6f0ee] p-2.5">
                          <span className="text-slate-400 block">Stream / Year</span>
                          <span className="font-semibold text-slate-800">
                            {detail.branch || detail.stream || '—'}
                          </span>
                        </div>
                        <div className="rounded-lg bg-[#f7faf9] border border-[#e6f0ee] p-2.5">
                          <span className="text-slate-400 block">Status</span>
                          <span className="font-semibold text-slate-800 capitalize">
                            {detail.verificationStatus}
                          </span>
                        </div>
                      </div>

                      {detail.verificationStatus === 'rejected' &&
                        detail.verificationNote && (
                          <div className="rounded-lg bg-rose-50 border border-rose-200 p-3 text-xs text-rose-800">
                            <strong className="block mb-0.5">Rejection Note:</strong>
                            <span>{detail.verificationNote}</span>
                          </div>
                        )}
                    </div>
                  </div>

                  {/* Submitted Roles, Banners & Service Prices */}
                  <div className="space-y-3 pt-4 border-t border-[#edf3f2]">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      Submitted Roles & Services ({detailRoleEntries.length})
                    </h3>
                    <div className="space-y-3">
                      {detailRoleEntries.map((entry, idx) => (
                        <div
                          key={`${entry.domain}-${idx}`}
                          className="rounded-xl border border-[#dceae8] bg-[#fafdfd] p-4 flex flex-col sm:flex-row gap-4"
                        >
                          <img
                            src={resolveFreelancerThumbnail({
                              domain: entry.domain,
                              thumbnail: entry.thumbnailUrl,
                            })}
                            alt={`${entry.domain} banner`}
                            className="w-full sm:w-40 aspect-[16/10] rounded-lg object-cover border border-[#cfe2df] shrink-0 bg-[#ebf6f5]"
                          />
                          <div className="flex-1 min-w-0 space-y-1.5">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="px-2 py-0.5 rounded-full bg-[#ebf6f5] border border-[#cde4e1] text-[11px] font-semibold text-[#2f7572]">
                                {entry.domain}
                              </span>
                              <span className="text-sm font-bold text-slate-900">
                                {entry.role}
                              </span>
                            </div>
                            {entry.bio && (
                              <p className="text-xs text-slate-600">{entry.bio}</p>
                            )}
                            {Array.isArray(entry.services) &&
                              entry.services.length > 0 && (
                                <div className="flex flex-wrap gap-1.5 pt-1">
                                  {entry.services.map((svc) => (
                                    <span
                                      key={svc.name}
                                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white border border-[#dceae8] text-xs text-slate-700"
                                    >
                                      <span>{svc.name}</span>
                                      <strong className="text-[#2f7572] tabular-nums">
                                        ₹{svc.price}
                                      </strong>
                                    </span>
                                  ))}
                                </div>
                              )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Bio, Skills, Achievements & Links */}
                  <div className="space-y-4 pt-4 border-t border-[#edf3f2]">
                    <div>
                      <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                        Bio
                      </h3>
                      <p className="text-xs sm:text-sm text-slate-700 leading-relaxed whitespace-pre-line text-justify [hyphens:auto]">
                        {detail.bio || 'No bio provided.'}
                      </p>
                    </div>

                    {Array.isArray(detail.skills) && detail.skills.length > 0 && (
                      <div>
                        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                          Skills
                        </h3>
                        <div className="flex flex-wrap gap-1.5">
                          {detail.skills.map((skill) => (
                            <span
                              key={skill}
                              className="px-2.5 py-1 rounded-md bg-[#ebf6f5] text-[#2f7572] text-xs font-medium"
                            >
                              {skill}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                    {Array.isArray(detail.workExperiences) &&
                      detail.workExperiences.length > 0 && (
                        <div>
                          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                            Work Experience
                          </h3>
                          <div className="space-y-2">
                            {detail.workExperiences.map((exp, i) => (
                              <div
                                key={`${exp.role}-${i}`}
                                className="rounded-lg border border-[#dceae8] bg-[#fafdfd] px-3 py-2.5 flex items-start gap-2.5"
                              >
                                <Briefcase className="w-4 h-4 text-[#2f7572] shrink-0 mt-0.5" />
                                <div className="min-w-0 text-xs space-y-0.5">
                                  <div className="flex flex-wrap items-center gap-1.5">
                                    <span className="font-bold text-slate-900">
                                      {exp.role}
                                    </span>
                                    <span className="px-1.5 py-0.5 rounded bg-[#ebf6f5] text-[#2f7572] text-[10px] font-semibold">
                                      {exp.positionType === 'Job' ? 'Job' : 'Internship'}
                                    </span>
                                  </div>
                                  {exp.company && (
                                    <p className="text-slate-600">{exp.company}</p>
                                  )}
                                  <p className="text-slate-500">
                                    {formatWorkExperiencePeriod(exp)}
                                  </p>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                    {detail.portfolioUrl && (
                      <div className="flex flex-wrap gap-2.5 pt-1">
                        <a
                          href={detail.portfolioUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#cfe2df] hover:border-[#2f7572] text-xs font-semibold text-[#2f7572]"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                          <span>Portfolio</span>
                        </a>
                      </div>
                    )}
                  </div>

                  {/* Reject Reason Input (when Reject clicked) */}
                  {rejectMode && (
                    <div className="rounded-xl border border-rose-200 bg-rose-50/70 p-4 space-y-2.5">
                      <label className="block text-xs font-semibold text-rose-900">
                        Reason for rejection (shown to the student so they can fix and resubmit)
                      </label>
                      <textarea
                        rows={2}
                        maxLength={400}
                        value={rejectNote}
                        onChange={(e) => setRejectNote(e.target.value)}
                        placeholder="e.g. Student ID photo is blurry or college name does not match..."
                        className="w-full px-3 py-2 rounded-lg border border-rose-200 bg-white text-xs sm:text-sm text-slate-900 outline-none focus:border-rose-400"
                      />
                    </div>
                  )}
                </>
              )}
            </div>

            {/* Modal Footer Actions: Reject / Verify */}
            {detail && (
              <div className="px-5 sm:px-6 py-4 border-t border-[#edf3f2] bg-[#fafdfd] flex flex-wrap items-center justify-end gap-2.5 shrink-0">
                {rejectMode ? (
                  <>
                    <button
                      type="button"
                      disabled={reviewing}
                      onClick={() => setRejectMode(false)}
                      className="px-4 py-2 rounded-lg border border-slate-200 bg-white text-xs sm:text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      disabled={reviewing}
                      onClick={() => submitReview('reject')}
                      className="px-5 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 disabled:opacity-60 text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      {reviewing ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <XCircle className="w-4 h-4" />
                      )}
                      <span>Confirm Reject</span>
                    </button>
                  </>
                ) : (
                  <>
                    {detail.verificationStatus !== 'rejected' && (
                      <button
                        type="button"
                        disabled={reviewing}
                        onClick={() => setRejectMode(true)}
                        className="px-4 py-2 rounded-lg border border-rose-200 bg-white hover:bg-rose-50 text-rose-700 text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <XCircle className="w-4 h-4" />
                        <span>Reject</span>
                      </button>
                    )}

                    {detail.verificationStatus !== 'verified' ? (
                      <button
                        type="button"
                        disabled={reviewing}
                        onClick={() => submitReview('verify')}
                        className="px-5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 shadow-sm cursor-pointer"
                      >
                        {reviewing ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <CheckCircle2 className="w-4 h-4" />
                        )}
                        <span>Verify Freelancer</span>
                      </button>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs sm:text-sm font-semibold">
                        <VerifiedBadge variant={getVerifiedBadgeVariant(detail)} size="xs" />
                        <span>Verified</span>
                      </span>
                    )}
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </main>
  );
}
