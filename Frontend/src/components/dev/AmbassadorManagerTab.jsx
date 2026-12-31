'use client';

import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Copy,
  Eye,
  EyeOff,
  GraduationCap,
  Loader2,
  ShieldCheck,
  Trash2,
  UserPlus,
} from 'lucide-react';
import { apiRequest } from '@/lib/apiClient';

export default function AmbassadorManagerTab({ showToast }) {
  const [ambassadors, setAmbassadors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [formError, setFormError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [lastCreated, setLastCreated] = useState(null);

  const [form, setForm] = useState({
    fullName: '',
    email: '',
    password: '',
    college: '',
  });

  // ScholarDB college autocomplete state (mirrors ManageAccountView)
  const [collegeSearching, setCollegeSearching] = useState(false);
  const [collegeSuggestions, setCollegeSuggestions] = useState([]);
  const [collegeDropdownOpen, setCollegeDropdownOpen] = useState(false);
  const [collegeSearchDone, setCollegeSearchDone] = useState(false);
  const [collegeManualMode, setCollegeManualMode] = useState(false);

  const loadAmbassadors = async () => {
    setLoading(true);
    try {
      const res = await apiRequest('/ambassadors/dev');
      setAmbassadors(
        Array.isArray(res?.data?.ambassadors) ? res.data.ambassadors : []
      );
    } catch (err) {
      showToast?.(err?.message || 'Could not load Student Ambassadors.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAmbassadors();
  }, []);

  useEffect(() => {
    if (collegeManualMode || !collegeDropdownOpen) return;
    const query = String(form.college || '').trim();
    if (query.length < 2) {
      setCollegeSuggestions([]);
      setCollegeSearching(false);
      setCollegeSearchDone(false);
      return;
    }

    let cancelled = false;
    setCollegeSearching(true);
    const timer = setTimeout(async () => {
      try {
        const res = await apiRequest(
          `/colleges/search?q=${encodeURIComponent(query)}`,
          { method: 'GET' }
        );
        if (!cancelled) {
          setCollegeSuggestions(
            Array.isArray(res?.data?.colleges) ? res.data.colleges : []
          );
          setCollegeSearchDone(true);
        }
      } catch {
        if (!cancelled) {
          setCollegeSuggestions([]);
          setCollegeSearchDone(true);
        }
      } finally {
        if (!cancelled) setCollegeSearching(false);
      }
    }, 280);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [form.college, collegeManualMode, collegeDropdownOpen]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    setLastCreated(null);

    const fullName = form.fullName.trim();
    const email = form.email.trim().toLowerCase();
    const password = form.password;
    const college = form.college.trim();

    if (fullName.length < 2) {
      setFormError('Please enter the ambassador’s full name.');
      return;
    }
    if (!email || !email.includes('@')) {
      setFormError('Please enter a valid email address.');
      return;
    }
    if (password.length < 8) {
      setFormError('Password must be at least 8 characters long.');
      return;
    }
    if (college.length < 2) {
      setFormError('Please select or enter a college name.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiRequest('/ambassadors/dev', {
        method: 'POST',
        body: { fullName, email, password, college },
      });
      const created = res?.data?.ambassador;
      if (created) {
        setAmbassadors((prev) => [created, ...prev]);
        setLastCreated({
          fullName: created.fullName,
          email: created.email,
          college: created.college,
          password,
        });
      }
      setForm({ fullName: '', email: '', password: '', college: '' });
      setCollegeDropdownOpen(false);
      setCollegeSuggestions([]);
      setCollegeManualMode(false);
      showToast?.(`Student Ambassador created for ${college}`);
    } catch (err) {
      setFormError(
        err?.message || 'Could not create Student Ambassador account.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (amb) => {
    setDeletingId(amb.id);
    setFormError('');
    try {
      await apiRequest(`/ambassadors/dev/${encodeURIComponent(amb.id)}`, {
        method: 'DELETE',
      });
      setAmbassadors((prev) => prev.filter((item) => item.id !== amb.id));
      setConfirmDeleteId(null);
      if (lastCreated?.email === amb.email) {
        setLastCreated(null);
      }
      showToast?.(`Deleted ambassador ${amb.fullName} (${amb.college})`);
    } catch (err) {
      showToast?.(err?.message || 'Could not delete ambassador.');
    } finally {
      setDeletingId(null);
    }
  };

  const copyText = async (value, label) => {
    try {
      await navigator.clipboard.writeText(value);
      showToast?.(`${label} copied`);
    } catch {
      showToast?.(`Could not copy ${label}`);
    }
  };

  const inputClass =
    'w-full px-3.5 py-2.5 rounded-lg border border-[#d6e4e2] focus:border-[#2f7572] focus:ring-2 focus:ring-[#2f7572]/15 bg-white text-sm text-slate-900 placeholder:text-slate-400 outline-none transition-all';
  const labelClass = 'block text-xs font-semibold text-slate-700 mb-1.5';

  return (
    <div className="space-y-6">
      {/* Add Student Ambassador Form Card */}
      <section className="rounded-2xl border border-[#dceae8] bg-white p-5 sm:p-7 shadow-[0_6px_24px_-16px_rgba(15,23,42,0.16)]">
        <div className="flex flex-wrap items-start justify-between gap-3 pb-4 mb-5 border-b border-[#edf3f2]">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#ebf6f5] border border-[#cde4e1] text-[#2f7572] flex items-center justify-center shrink-0">
              <UserPlus className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-slate-900">
                Add Student Ambassador
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                Assign one verified Student Ambassador per college to review Student IDs and approve freelancers.
              </p>
            </div>
          </div>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#f4fbfa] border border-[#cfe4e1] text-[11px] font-semibold text-[#2f7572]">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>1 Ambassador / College</span>
          </span>
        </div>

        {formError && (
          <div
            role="alert"
            className="mb-5 p-4 rounded-xl border border-rose-200 bg-rose-50/90 flex items-start gap-3 text-xs sm:text-sm text-rose-800"
          >
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
            <div className="space-y-0.5">
              <p className="font-semibold">Cannot create Student Ambassador</p>
              <p>{formError}</p>
            </div>
          </div>
        )}

        {lastCreated && (
          <div className="mb-5 p-4 rounded-xl border border-emerald-200 bg-emerald-50/80 space-y-2.5">
            <div className="flex items-start gap-2.5 text-emerald-900">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <div className="min-w-0">
                <p className="text-sm font-bold">
                  Ambassador created for {lastCreated.college}
                </p>
                <p className="text-xs text-emerald-800 mt-0.5">
                  Share these login details with <strong>{lastCreated.fullName}</strong> so they can sign in at the Login page. Password is only shown once.
                </p>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1 text-xs">
              <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-white border border-emerald-200">
                <div className="min-w-0">
                  <span className="text-slate-400 block text-[10px] uppercase tracking-wider font-semibold">
                    Email
                  </span>
                  <span className="font-semibold text-slate-800 truncate block">
                    {lastCreated.email}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => copyText(lastCreated.email, 'Email')}
                  className="p-1.5 rounded-md hover:bg-emerald-50 text-emerald-700 cursor-pointer shrink-0"
                  title="Copy email"
                >
                  <Copy className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-white border border-emerald-200">
                <div className="min-w-0">
                  <span className="text-slate-400 block text-[10px] uppercase tracking-wider font-semibold">
                    Temporary Password
                  </span>
                  <span className="font-mono font-semibold text-slate-800 truncate block">
                    {lastCreated.password}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => copyText(lastCreated.password, 'Password')}
                  className="p-1.5 rounded-md hover:bg-emerald-50 text-emerald-700 cursor-pointer shrink-0"
                  title="Copy password"
                >
                  <Copy className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className={labelClass}>
                Full Name <span className="text-[#2f7572]">*</span>
              </label>
              <input
                type="text"
                required
                value={form.fullName}
                onChange={(e) => {
                  setForm((p) => ({ ...p, fullName: e.target.value }));
                  if (formError) setFormError('');
                }}
                placeholder="e.g. Rohan Sharma"
                className={inputClass}
              />
            </div>

            <div>
              <label className={labelClass}>
                Email Address <span className="text-[#2f7572]">*</span>
              </label>
              <input
                type="email"
                required
                value={form.email}
                onChange={(e) => {
                  setForm((p) => ({ ...p, email: e.target.value }));
                  if (formError) setFormError('');
                }}
                placeholder="ambassador@college.edu"
                className={inputClass}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className={labelClass}>
                Password <span className="text-[#2f7572]">*</span>
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={8}
                  value={form.password}
                  onChange={(e) => {
                    setForm((p) => ({ ...p, password: e.target.value }));
                    if (formError) setFormError('');
                  }}
                  placeholder="Minimum 8 characters"
                  className={`${inputClass} pr-10`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>

            {/* College Name with ScholarDB Autofetch */}
            <div className="relative">
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <label className="text-xs font-semibold text-slate-700">
                  College / University Name (ScholarDB){' '}
                  <span className="text-[#2f7572]">*</span>
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setCollegeManualMode((v) => !v);
                    setCollegeDropdownOpen(false);
                    setCollegeSuggestions([]);
                  }}
                  className="text-[11px] font-semibold text-[#2f7572] hover:underline cursor-pointer"
                >
                  {collegeManualMode ? 'Use Search' : 'Enter Manually'}
                </button>
              </div>
              <div className="relative">
                <input
                  type="text"
                  required
                  value={form.college}
                  onFocus={() => {
                    if (!collegeManualMode) setCollegeDropdownOpen(true);
                  }}
                  onBlur={() => {
                    setTimeout(() => setCollegeDropdownOpen(false), 180);
                  }}
                  onChange={(e) => {
                    setForm((p) => ({ ...p, college: e.target.value }));
                    if (!collegeManualMode) setCollegeDropdownOpen(true);
                    if (formError) setFormError('');
                  }}
                  placeholder={
                    collegeManualMode
                      ? 'Type full college or university name'
                      : 'Start typing to autofetch from ScholarDB...'
                  }
                  className={inputClass}
                />
                {!collegeManualMode && collegeSearching && (
                  <Loader2 className="w-4 h-4 animate-spin text-[#2f7572] absolute right-3 top-1/2 -translate-y-1/2" />
                )}
              </div>

              {!collegeManualMode &&
                collegeDropdownOpen &&
                String(form.college || '').trim().length >= 2 && (
                  <div className="absolute left-0 right-0 top-full mt-1.5 z-30 max-h-60 overflow-y-auto rounded-xl border border-[#cfe2df] bg-white shadow-[0_14px_34px_-12px_rgba(15,23,42,0.22)]">
                    {collegeSearching ? (
                      <div className="px-3.5 py-3 text-xs text-slate-500 flex items-center gap-2">
                        <Loader2 className="w-3.5 h-3.5 animate-spin text-[#2f7572]" />
                        <span>Searching ScholarDB colleges...</span>
                      </div>
                    ) : collegeSuggestions.length > 0 ? (
                      collegeSuggestions.map((item) => {
                        const label =
                          typeof item === 'string'
                            ? item
                            : item?.name || item?.title || '';
                        const sub =
                          typeof item === 'object'
                            ? [item?.city, item?.state, item?.country]
                                .filter(Boolean)
                                .join(', ')
                            : '';
                        if (!label) return null;
                        return (
                          <button
                            key={`${label}-${sub}`}
                            type="button"
                            onMouseDown={(e) => {
                              e.preventDefault();
                              setForm((p) => ({ ...p, college: label }));
                              setCollegeDropdownOpen(false);
                              setFormError('');
                            }}
                            className="w-full px-3.5 py-2.5 text-left hover:bg-[#f1f9f8] border-b last:border-b-0 border-[#edf4f3] transition-colors cursor-pointer"
                          >
                            <span className="block text-xs sm:text-sm font-semibold text-slate-800">
                              {label}
                            </span>
                            {sub && (
                              <span className="block text-[11px] text-slate-500">
                                {sub}
                              </span>
                            )}
                          </button>
                        );
                      })
                    ) : collegeSearchDone ? (
                      <div className="px-3.5 py-3 text-xs text-slate-500 space-y-1">
                        <p>No matches found in ScholarDB.</p>
                        <button
                          type="button"
                          onMouseDown={(e) => {
                            e.preventDefault();
                            setCollegeManualMode(true);
                            setCollegeDropdownOpen(false);
                          }}
                          className="font-semibold text-[#2f7572] hover:underline cursor-pointer"
                        >
                          Keep typed name manually
                        </button>
                      </div>
                    ) : null}
                  </div>
                )}
            </div>
          </div>

          <div className="pt-2 flex justify-end">
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2.5 rounded-lg bg-[#2f7572] hover:bg-[#245e5b] disabled:opacity-60 text-white text-sm font-semibold inline-flex items-center gap-2 shadow-sm transition-colors cursor-pointer"
            >
              {submitting ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <UserPlus className="w-4 h-4" />
              )}
              <span>
                {submitting ? 'Creating Account...' : 'Create Ambassador Account'}
              </span>
            </button>
          </div>
        </form>
      </section>

      {/* Active Ambassadors List */}
      <section className="rounded-2xl border border-[#dceae8] bg-white p-5 sm:p-7 shadow-[0_6px_24px_-16px_rgba(15,23,42,0.16)]">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-4 mb-4 border-b border-[#edf3f2]">
          <div>
            <h2 className="text-base sm:text-lg font-bold text-slate-900">
              Assigned Student Ambassadors
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Delete an ambassador to free up their college slot before creating a new one.
            </p>
          </div>
          <span className="px-2.5 py-1 rounded-full bg-[#ebf6f5] text-[#2f7572] text-xs font-semibold tabular-nums">
            {ambassadors.length} {ambassadors.length === 1 ? 'College' : 'Colleges'}
          </span>
        </div>

        {loading ? (
          <div className="py-12 flex flex-col items-center justify-center gap-2 text-slate-500 text-sm">
            <Loader2 className="w-5 h-5 animate-spin text-[#2f7572]" />
            <span>Loading ambassadors...</span>
          </div>
        ) : ambassadors.length === 0 ? (
          <div className="py-12 text-center space-y-2">
            <GraduationCap className="w-8 h-8 text-[#5cbdb9] mx-auto" />
            <p className="text-sm font-semibold text-slate-700">
              No Student Ambassadors added yet
            </p>
            <p className="text-xs text-slate-500">
              Create your first college ambassador using the form above.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {ambassadors.map((amb) => {
              const isConfirming = confirmDeleteId === amb.id;
              const isDeleting = deletingId === amb.id;

              return (
                <div
                  key={amb.id}
                  className="rounded-xl border border-[#dceae8] bg-[#fafdfd] p-4 space-y-3 flex flex-col"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-full bg-[#2f7572] text-white font-bold text-sm flex items-center justify-center shrink-0">
                        {(amb.fullName?.trim()?.[0] || 'A').toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <h3 className="text-sm font-bold text-slate-900 truncate">
                          {amb.fullName}
                        </h3>
                        <p className="text-xs text-slate-500 truncate">
                          {amb.email}
                        </p>
                        <p className="text-xs font-semibold text-[#2f7572] mt-1 inline-flex items-center gap-1">
                          <GraduationCap className="w-3.5 h-3.5 shrink-0" />
                          <span className="break-words">{amb.college}</span>
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Verification Counters */}
                  <div className="grid grid-cols-3 gap-2 pt-2 border-t border-[#e6f0ee] text-center">
                    <div className="rounded-lg bg-amber-50/90 border border-amber-200/80 py-1.5">
                      <p className="text-sm font-bold text-amber-800 tabular-nums">
                        {amb.pendingCount}
                      </p>
                      <p className="text-[10px] font-semibold uppercase tracking-wider text-amber-700">
                        Pending
                      </p>
                    </div>
                    <div className="rounded-lg bg-emerald-50/90 border border-emerald-200/80 py-1.5">
                      <p className="text-sm font-bold text-emerald-800 tabular-nums">
                        {amb.verifiedCount}
                      </p>
                      <p className="text-[10px] font-semibold uppercase tracking-wider text-emerald-700">
                        Verified
                      </p>
                    </div>
                    <div className="rounded-lg bg-rose-50/90 border border-rose-200/80 py-1.5">
                      <p className="text-sm font-bold text-rose-800 tabular-nums">
                        {amb.rejectedCount}
                      </p>
                      <p className="text-[10px] font-semibold uppercase tracking-wider text-rose-700">
                        Rejected
                      </p>
                    </div>
                  </div>

                  {/* Delete Control */}
                  <div className="mt-auto pt-1 flex items-center justify-end gap-2">
                    {isConfirming ? (
                      <>
                        <button
                          type="button"
                          disabled={isDeleting}
                          onClick={() => setConfirmDeleteId(null)}
                          className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-600 hover:bg-slate-50 cursor-pointer"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          disabled={isDeleting}
                          onClick={() => handleDelete(amb)}
                          className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                        >
                          {isDeleting && (
                            <Loader2 className="w-3 h-3 animate-spin" />
                          )}
                          <span>Confirm Delete</span>
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(amb.id)}
                        className="px-3 py-1.5 rounded-lg border border-[#ebd2d6] bg-white hover:bg-rose-50 text-rose-700 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Delete Ambassador</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
