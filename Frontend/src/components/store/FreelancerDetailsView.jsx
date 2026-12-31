'use client';

import React, { useEffect, useState } from 'react';
import {
  Briefcase,
  Building2,
  Calendar,
  ExternalLink,
  GraduationCap,
  Lock,
  MapPin,
  Send,
  Star,
} from 'lucide-react';
import BackButton from '@/components/common/BackButton';
import VerifiedBadge from '@/components/common/VerifiedBadge';
import {
  formatWorkExperiencePeriod,
  normalizePortfolioUrl,
  parseHostelInfo,
  resolveFreelancerPortrait,
} from '@/utils/freelancer';

export default function FreelancerDetailsView({
  freelancer,
  backLabel = 'Back',
  goBack,
  isFreelancerAccount = false,
  freelancerChatBlockedMsg = "You are a freelancer, so you can't communicate with freelancers. Make a student account to chat.",
  onRequestProject,
  showToast,
}) {
  const initialAvatar = resolveFreelancerPortrait(freelancer);
  const [avatarSrc, setAvatarSrc] = useState(initialAvatar);
  const [bioExpanded, setBioExpanded] = useState(false);

  useEffect(() => {
    setAvatarSrc(initialAvatar);
    setBioExpanded(false);
  }, [initialAvatar, freelancer?.id]);

  if (!freelancer) return null;

  const detailHostel = parseHostelInfo(freelancer.hostel);
  const responseTime = freelancer.responseTime || detailHostel?.responseTime || '';
  const collegeName = freelancer.college || detailHostel?.hall || '';
  const lowestCostDigits = String(
    freelancer.lowestProjectCost ?? freelancer.price ?? '99'
  ).replace(/\D/g, '');
  const detailLowestCost = `₹${lowestCostDigits || '99'}`;
  const detailDomain = freelancer.domain || freelancer.role || '';
  const detailPortfolioUrl = normalizePortfolioUrl(freelancer.portfolioUrl);
  const displayAvatar = freelancer.avatar || avatarSrc;
  const ratingVal = Number(freelancer.rating ?? 5);
  const ratingLabel = ratingVal.toFixed(1);
  const ratingCount = Number(freelancer.ratingCount ?? 0);
  const filledStars = Math.max(1, Math.min(5, Math.round(ratingVal)));

  // Build classic text-only service groups strictly from roleEntries (with individual prices per service)
  const roleEntries = Array.isArray(freelancer.roleEntries)
    ? freelancer.roleEntries.filter((e) => e && e.domain)
    : [];
  const servicePricesMap =
    freelancer.servicePrices && typeof freelancer.servicePrices === 'object'
      ? freelancer.servicePrices
      : {};

  const rawCoreSkills = Array.isArray(freelancer.customCoreSkills)
    ? freelancer.customCoreSkills.map((s) => String(s || '').trim()).filter(Boolean)
    : [];
  const rawSpecialistList = String(freelancer.specialistIn || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  const fallbackNames = Array.from(
    new Set(
      rawCoreSkills.length > 0
        ? rawCoreSkills
        : rawSpecialistList.length > 0
          ? rawSpecialistList
          : detailDomain
            ? [detailDomain]
            : []
    )
  );
  const serviceGroups =
    roleEntries.length > 0
      ? roleEntries.map((entry) => ({
          domain: entry.domain,
          role: entry.role || freelancer.role,
          bio: entry.bio || '',
          services:
            Array.isArray(entry.services) && entry.services.length > 0
              ? entry.services.map((s) => ({
                  name: String(s.name).trim(),
                  price: Number(s.price) || Number(entry.startingPrice) || Number(lowestCostDigits) || 99,
                }))
              : fallbackNames.map((name) => ({
                  name,
                  price: Number(servicePricesMap[name]) || Number(lowestCostDigits) || 99,
                })),
        }))
      : fallbackNames.length > 0
        ? [
            {
              domain: detailDomain,
              role: freelancer.role,
              bio: '',
              services: fallbackNames.map((name) => ({
                name,
                price: Number(servicePricesMap[name]) || Number(lowestCostDigits) || 99,
              })),
            },
          ]
        : [];
  const allDomainBadges =
    roleEntries.length > 0
      ? Array.from(new Set(roleEntries.map((e) => e.domain).filter(Boolean)))
      : detailDomain
        ? [detailDomain]
        : [];

  const skills = Array.isArray(freelancer.skills)
    ? freelancer.skills.filter(Boolean)
    : [];
  const workExperiences = Array.isArray(freelancer.workExperiences)
    ? freelancer.workExperiences.filter((w) => w && w.role)
    : [];

  const bioText = String(freelancer.bio || '').trim();
  const isLongBio = bioText.length > 260;
  const visibleBio =
    isLongBio && !bioExpanded ? `${bioText.slice(0, 260).trimEnd()}...` : bioText;

  const handleActionClick = () => {
    if (isFreelancerAccount) {
      showToast?.(freelancerChatBlockedMsg);
      return;
    }
    onRequestProject?.(freelancer);
  };

  return (
    <main className="flex-1 bg-white pb-16">
      {/* Top Strip: Back button + optional Portfolio link */}
      <div className="bg-[#ebf6f5]/70 border-b border-[#e0ecea]">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-between gap-3">
          <BackButton onClick={goBack} label={backLabel} variant="box" />

          {detailPortfolioUrl && (
            <a
              href={detailPortfolioUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-[#cfe2df] hover:border-[#245e5b] bg-white text-xs sm:text-[13px] font-medium text-slate-800 hover:text-[#245e5b] transition-colors shrink-0"
            >
              <span>Portfolio & Works</span>
              <ExternalLink className="w-3.5 h-3.5 shrink-0" />
            </a>
          )}
        </div>
      </div>

      {/* Main Classic 2-Column Freelancer Profile Layout */}
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 sm:py-11">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
          {/* Left Column: Profile Header, About, Skills, Text-Only Services & Achievements */}
          <div className="lg:col-span-8 space-y-9 min-w-0">
            {/* Profile Identity Header */}
            <div className="flex flex-col sm:flex-row sm:items-center gap-5 sm:gap-6">
              <div className="relative w-24 h-24 sm:w-28 sm:h-28 shrink-0">
                {displayAvatar ? (
                  <img
                    src={displayAvatar}
                    alt={freelancer.name}
                    decoding="async"
                    onError={() => {
                      if (avatarSrc !== '/images/freelancers/rohan-das.jpg') {
                        setAvatarSrc('/images/freelancers/rohan-das.jpg');
                      }
                    }}
                    className="w-full h-full rounded-full object-cover object-top border border-[#d6e6e3] bg-[#f4fbfa]"
                  />
                ) : (
                  <div className="w-full h-full rounded-full bg-[#ebf6f5] border border-[#d6e6e3] text-[#2f7572] font-bold text-3xl flex items-center justify-center">
                    {(freelancer.name?.trim()?.[0] || 'F').toUpperCase()}
                  </div>
                )}
                <span
                  title="On Campus"
                  className="absolute bottom-1.5 right-1.5 w-4 h-4 rounded-full bg-emerald-500 ring-2 ring-white"
                />
              </div>

              <div className="min-w-0 space-y-1.5">
                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-2">
                  <h1 className="text-2xl sm:text-[26px] font-bold text-slate-900 leading-[30px] sm:leading-[32px] inline-flex items-center gap-2">
                    <span>{freelancer.name}</span>
                    {(freelancer.isVerified || freelancer.verificationStatus === 'verified') && (
                      <VerifiedBadge />
                    )}
                  </h1>
                  {allDomainBadges.map((dom) => (
                    <span
                      key={dom}
                      className="h-[30px] sm:h-[32px] inline-flex items-center text-xs sm:text-[13px] font-medium text-[#2f7572] bg-[#ebf6f5] border border-[#d4e7e4] px-3.5 rounded-full leading-none"
                    >
                      {dom}
                    </span>
                  ))}
                </div>

                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs sm:text-[13px] text-slate-600">
                  <span className="inline-flex items-center gap-1 font-semibold text-slate-900 tabular-nums">
                    <Star className="w-3.5 h-3.5 fill-[#2f7572] text-[#2f7572]" />
                    <span>{ratingLabel}</span>
                    {ratingCount > 0 && (
                      <span className="font-normal text-slate-500">
                        ({ratingCount})
                      </span>
                    )}
                  </span>
                  <span className="text-slate-300">·</span>
                  <span className="tabular-nums">
                    {Number(freelancer.projects ?? 0)}{' '}
                    {Number(freelancer.projects ?? 0) === 1 ? 'project' : 'projects'} completed
                  </span>
                </div>

                {freelancer.role && (
                  <p className="text-sm sm:text-[15px] font-medium text-slate-800">
                    {freelancer.role}
                  </p>
                )}

                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs sm:text-[13px] text-slate-600 pt-0.5">
                  {collegeName && (
                    <span className="inline-flex items-center gap-1.5 min-w-0">
                      <MapPin className="w-3.5 h-3.5 text-[#2f7572] shrink-0" />
                      <span className="truncate">{collegeName}</span>
                    </span>
                  )}
                  {freelancer.branch && (
                    <span className="inline-flex items-center gap-1.5 min-w-0">
                      <GraduationCap className="w-3.5 h-3.5 text-[#2f7572] shrink-0" />
                      <span className="truncate">{freelancer.branch}</span>
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* About Me */}
            {bioText && (
              <section className="space-y-2.5">
                <h2 className="text-base font-bold text-slate-900">About me</h2>
                <p className="text-sm text-slate-600 leading-relaxed">
                  {visibleBio}{' '}
                  {isLongBio && (
                    <button
                      type="button"
                      onClick={() => setBioExpanded((v) => !v)}
                      className="font-semibold text-slate-900 underline underline-offset-2 hover:text-[#2f7572] transition-colors cursor-pointer"
                    >
                      {bioExpanded ? 'Show less' : 'Read more'}
                    </button>
                  )}
                </p>
              </section>
            )}

            {/* Skills */}
            {skills.length > 0 && (
              <section className="space-y-3">
                <h2 className="text-base font-bold text-slate-900">Skills</h2>
                <div className="flex flex-wrap gap-2">
                  {skills.map((skill) => (
                    <span
                      key={skill}
                      className="px-3.5 py-1.5 rounded-full border border-[#d6e4e2] bg-white text-xs sm:text-[13px] font-medium text-slate-700"
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              </section>
            )}

            {/* See My Services — Classic Designed Text-Only Cards with Individual Prices */}
            {serviceGroups.length > 0 && (
              <section className="pt-2 space-y-6">
                <h2 className="text-lg font-bold text-slate-900">
                  See my services
                </h2>

                <div className="space-y-6">
                  {serviceGroups.map((group) => (
                    <div key={`${group.domain}-${group.role}`} className="space-y-3">
                      {serviceGroups.length > 1 && (
                        <div className="pb-2 border-b border-[#e5eeee] flex flex-wrap items-baseline justify-between gap-2">
                          <div>
                            <h3 className="text-sm font-bold text-[#2f7572] uppercase tracking-[0.08em]">
                              {group.domain}
                            </h3>
                            {group.role && (
                              <p className="text-xs text-slate-500 mt-0.5">
                                {group.role}
                                {group.bio ? ` · ${group.bio}` : ''}
                              </p>
                            )}
                          </div>
                          <span className="text-xs font-semibold text-slate-600 tabular-nums">
                            {group.services.length}{' '}
                            {group.services.length === 1 ? 'Service' : 'Services'}
                          </span>
                        </div>
                      )}

                      <div className="grid grid-cols-2 gap-2.5 sm:gap-4">
                        {group.services.map((svc) => (
                          <article
                            key={`${group.domain}-${svc.name}`}
                            className="relative rounded-xl border border-[#dceae8] hover:border-[#8ec9c3] bg-white p-3 sm:p-5 flex flex-col justify-between gap-3 sm:gap-5 shadow-[0_6px_20px_-16px_rgba(15,23,42,0.18)] hover:shadow-[0_12px_28px_-16px_rgba(47,117,114,0.28)] transition-all overflow-hidden min-w-0"
                          >
                            <span
                              aria-hidden="true"
                              className="absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-[#245e5b] via-[#5cbdb9] to-[#cbe8e5]"
                            />

                            <div className="space-y-1 sm:space-y-2 pt-0.5 min-w-0">
                              {group.domain && (
                                <p className="text-[10px] sm:text-[11px] font-semibold uppercase tracking-[0.1em] sm:tracking-[0.12em] text-[#2f7572] truncate">
                                  {group.domain}
                                </p>
                              )}
                              <h3 className="text-[13px] sm:text-[15px] font-bold text-slate-900 leading-snug break-words">
                                {svc.name}
                              </h3>
                              {(group.role || collegeName) && (
                                <p className="text-[11px] sm:text-xs text-slate-500 leading-relaxed line-clamp-2">
                                  {group.role}
                                  {collegeName ? ` · ${collegeName}` : ''}
                                </p>
                              )}
                            </div>

                            <div className="pt-2.5 sm:pt-3.5 border-t border-[#edf3f2] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 sm:gap-3">
                              <div className="leading-tight min-w-0">
                                <p className="text-[10px] sm:text-[11px] font-medium text-slate-500">
                                  Service Price
                                </p>
                                <p className="text-xs sm:text-sm font-bold text-slate-900 tabular-nums mt-0.5">
                                  ₹{svc.price}{' '}
                                  <span className="text-[10px] sm:text-xs font-normal text-slate-500">
                                    / project
                                  </span>
                                </p>
                              </div>

                              {isFreelancerAccount ? (
                                <button
                                  type="button"
                                  aria-disabled="true"
                                  onClick={handleActionClick}
                                  className="w-full sm:w-auto h-8 px-2.5 sm:px-3 rounded-md border border-slate-200 bg-slate-50 text-slate-400 text-[11px] sm:text-xs font-medium inline-flex items-center justify-center gap-1 cursor-not-allowed shrink-0"
                                >
                                  <Lock className="w-3 h-3 shrink-0" />
                                  <span>Blocked</span>
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={handleActionClick}
                                  className="w-full sm:w-auto h-8 px-2.5 sm:px-3.5 rounded-md border border-[#c7dbd8] hover:border-[#245e5b] bg-white hover:bg-[#f2f9f8] text-slate-800 hover:text-[#245e5b] text-[11px] sm:text-xs font-semibold inline-flex items-center justify-center transition-colors cursor-pointer shrink-0 whitespace-nowrap"
                                >
                                  Req for Project
                                </button>
                              )}
                            </div>
                          </article>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Work Experience — Classic Career Timeline Cards */}
            {workExperiences.length > 0 && (
              <section className="pt-2 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-lg font-bold text-slate-900">
                    Work Experience
                  </h2>
                  <span className="text-xs font-medium text-slate-500 tabular-nums">
                    {workExperiences.length}{' '}
                    {workExperiences.length === 1 ? 'Role' : 'Roles'}
                  </span>
                </div>

                <div className="relative space-y-3.5 pl-6">
                  {/* Continuous subtle timeline rail */}
                  <span
                    aria-hidden="true"
                    className="absolute left-[7px] top-3 bottom-3 w-[2px] rounded-full bg-gradient-to-b from-[#2f7572] via-[#b8dcd8] to-[#e5eeee]"
                  />

                  {workExperiences.map((exp, idx) => {
                    const isJob = exp.positionType === 'Job';
                    const isCurrent = Boolean(exp.isCurrent);
                    const startM = String(exp.startDate || '').match(/^(\d{4})-(0[1-9]|1[0-2])$/);
                    const now = new Date();
                    const endM = isCurrent
                      ? [null, String(now.getFullYear()), String(now.getMonth() + 1).padStart(2, '0')]
                      : String(exp.endDate || '').match(/^(\d{4})-(0[1-9]|1[0-2])$/);
                    let durationLabel = '';
                    if (startM && endM) {
                      const totalMonths = Math.max(
                        1,
                        (Number(endM[1]) - Number(startM[1])) * 12 +
                          (Number(endM[2]) - Number(startM[2])) +
                          1
                      );
                      const yrs = Math.floor(totalMonths / 12);
                      const mos = totalMonths % 12;
                      durationLabel = [
                        yrs > 0 ? `${yrs} ${yrs === 1 ? 'yr' : 'yrs'}` : '',
                        mos > 0 ? `${mos} ${mos === 1 ? 'mo' : 'mos'}` : '',
                      ]
                        .filter(Boolean)
                        .join(' ');
                    }

                    return (
                      <div
                        key={`${exp.role}-${exp.startDate}-${idx}`}
                        className="relative"
                      >
                        {/* Timeline node dot aligned cleanly on the rail */}
                        <span
                          aria-hidden="true"
                          className={`absolute -left-[22px] top-6 w-3.5 h-3.5 rounded-full ring-4 ring-white z-10 flex items-center justify-center ${
                            isCurrent ? 'bg-emerald-500' : 'bg-[#2f7572]'
                          }`}
                        >
                          {isCurrent && (
                            <span className="w-1.5 h-1.5 rounded-full bg-white" />
                          )}
                        </span>

                        <article className="group relative rounded-xl border border-[#dceae8] hover:border-[#8ec9c3] bg-white p-4 sm:p-5 shadow-[0_6px_20px_-16px_rgba(15,23,42,0.18)] hover:shadow-[0_14px_30px_-16px_rgba(47,117,114,0.28)] transition-all duration-200 overflow-hidden">
                          {/* Left accent edge matching See My Services cards */}
                          <span
                            aria-hidden="true"
                            className={`absolute inset-y-0 left-0 w-[3px] ${
                              isCurrent
                                ? 'bg-gradient-to-b from-emerald-500 to-[#5cbdb9]'
                                : 'bg-gradient-to-b from-[#245e5b] to-[#cbe8e5]'
                            }`}
                          />

                          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                            <div className="flex items-start gap-3.5 min-w-0">
                              <div
                                className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 transition-colors ${
                                  isJob
                                    ? 'bg-[#1f4f4d] border-[#194240] text-white'
                                    : 'bg-[#ebf6f5] border-[#cde4e1] text-[#2f7572]'
                                }`}
                              >
                                <Briefcase className="w-4 h-4" strokeWidth={1.9} />
                              </div>

                              <div className="min-w-0 space-y-1">
                                <div className="flex flex-wrap items-center gap-2">
                                  <h3 className="text-sm sm:text-[15px] font-bold text-slate-900 leading-snug">
                                    {exp.role}
                                  </h3>
                                  <span
                                    className={`px-2 py-0.5 rounded-full border text-[10px] font-semibold uppercase tracking-[0.06em] ${
                                      isJob
                                        ? 'bg-slate-900/5 border-slate-300 text-slate-700'
                                        : 'bg-[#ebf6f5] border-[#cde4e1] text-[#2f7572]'
                                    }`}
                                  >
                                    {isJob ? 'Job' : 'Internship'}
                                  </span>
                                  {isCurrent && (
                                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-[10px] font-semibold text-emerald-700">
                                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                                      Current
                                    </span>
                                  )}
                                </div>

                                {exp.company && (
                                  <p className="inline-flex items-center gap-1.5 text-xs sm:text-[13px] font-medium text-slate-600">
                                    <Building2 className="w-3.5 h-3.5 text-[#2f7572] shrink-0" />
                                    <span className="truncate">{exp.company}</span>
                                  </p>
                                )}
                              </div>
                            </div>

                            {/* Date & Duration Pill */}
                            <div className="sm:text-right shrink-0 pl-[54px] sm:pl-0">
                              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#f5f9f8] border border-[#dceae8] text-[11px] font-semibold text-slate-700 tabular-nums whitespace-nowrap">
                                <Calendar className="w-3 h-3 text-[#2f7572] shrink-0" />
                                <span>{formatWorkExperiencePeriod(exp)}</span>
                              </span>
                              {durationLabel && (
                                <p className="text-[11px] text-slate-500 mt-1 tabular-nums">
                                  {durationLabel}
                                </p>
                              )}
                            </div>
                          </div>
                        </article>
                      </div>
                    );
                  })}
                </div>
              </section>
            )}
          </div>

          {/* Right Column: Sticky Classic Contact / Request Card */}
          <aside className="lg:col-span-4 lg:sticky lg:top-8">
            <div className="rounded-xl border border-[#dceae8] bg-white p-5 sm:p-6 shadow-[0_10px_28px_-20px_rgba(15,23,42,0.22)] space-y-4">
              <div className="flex items-center gap-3">
                <div className="relative w-11 h-11 shrink-0">
                  {displayAvatar ? (
                    <img
                      src={displayAvatar}
                      alt={freelancer.name}
                      decoding="async"
                      onError={() => {
                        if (avatarSrc !== '/images/freelancers/rohan-das.jpg') {
                          setAvatarSrc('/images/freelancers/rohan-das.jpg');
                        }
                      }}
                      className="w-full h-full rounded-full object-cover object-top border border-[#d6e6e3] bg-[#f4fbfa]"
                    />
                  ) : (
                    <div className="w-full h-full rounded-full bg-[#ebf6f5] border border-[#d6e6e3] text-[#2f7572] font-bold text-sm flex items-center justify-center">
                      {(freelancer.name?.trim()?.[0] || 'F').toUpperCase()}
                    </div>
                  )}
                  <span
                    title="On Campus"
                    className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full bg-emerald-500 ring-2 ring-white"
                  />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-slate-900 truncate">
                    {freelancer.name}
                  </p>
                  <p className="text-xs text-slate-500">
                    {freelancer.status || 'On Campus'}
                  </p>
                </div>
              </div>

              {isFreelancerAccount ? (
                <button
                  type="button"
                  aria-disabled="true"
                  title="Blocked for Freelancer accounts"
                  onClick={handleActionClick}
                  className="w-full h-10 px-4 rounded-lg border border-slate-200 bg-slate-50 text-slate-400 text-sm font-medium inline-flex items-center justify-center gap-2 cursor-not-allowed"
                >
                  <Lock className="w-4 h-4 shrink-0" />
                  <span>Blocked</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleActionClick}
                  className="w-full h-10 px-4 rounded-lg bg-[#245e5b] hover:bg-[#1c4b49] active:scale-[0.99] text-white text-sm font-semibold shadow-sm inline-flex items-center justify-center gap-2 transition-all cursor-pointer"
                >
                  <Send className="w-4 h-4 shrink-0" />
                  <span>Req for Project</span>
                </button>
              )}

              <div className="space-y-1 text-center text-xs text-slate-500 pt-1">
                {responseTime && (
                  <p>
                    Average response time:{' '}
                    <span className="font-medium text-slate-700">
                      {responseTime}
                    </span>
                  </p>
                )}
                <p>
                  Starting from{' '}
                  <span className="font-semibold text-slate-800 tabular-nums">
                    {detailLowestCost}
                  </span>
                </p>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </main>
  );
}
