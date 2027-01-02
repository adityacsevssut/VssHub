'use client';

import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  Building2,
  CheckCircle2,
  Copy,
  Eye,
  EyeOff,
  Loader2,
  ShieldCheck,
  Store,
  Trash2,
  UserCheck,
  UserPlus,
} from 'lucide-react';
import VerifiedBadge from '@/components/common/VerifiedBadge';
import { apiRequest } from '@/lib/apiClient';

function formatShortDate(value) {
  if (!value) return 'Never';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export default function CoDevelopersTab({ showToast }) {
  const [coDevelopers, setCoDevelopers] = useState([]);
  const [queueCounts, setQueueCounts] = useState({
    pending: 0,
    verified: 0,
    rejected: 0,
  });
  const [managerCount, setManagerCount] = useState(0);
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
  });

  const loadCoDevelopers = async () => {
    setLoading(true);
    try {
      const res = await apiRequest('/co-developers/dev');
      setCoDevelopers(
        Array.isArray(res?.data?.coDevelopers) ? res.data.coDevelopers : []
      );
      if (res?.data?.queueCounts) {
        setQueueCounts({
          pending: Number(res.data.queueCounts.pending || 0),
          verified: Number(res.data.queueCounts.verified || 0),
          rejected: Number(res.data.queueCounts.rejected || 0),
        });
      }
      setManagerCount(Number(res?.data?.managerCount || 0));
    } catch (err) {
      showToast?.(err?.message || 'Could not load Co-Developers.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCoDevelopers();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    setLastCreated(null);

    const fullName = form.fullName.trim();
    const email = form.email.trim().toLowerCase();
    const password = form.password;

    if (fullName.length < 2) {
      setFormError('Please enter the co-developer’s full name.');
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

    setSubmitting(true);
    try {
      const res = await apiRequest('/co-developers/dev', {
        method: 'POST',
        body: { fullName, email, password },
      });
      const created = res?.data?.coDeveloper;
      if (created) {
        setCoDevelopers((prev) => [created, ...prev]);
        setLastCreated({
          fullName: created.fullName,
          email: created.email,
          password,
        });
      }
      setForm({ fullName: '', email: '', password: '' });
      showToast?.(`Co-Developer account created for ${fullName}`);
    } catch (err) {
      setFormError(err?.message || 'Could not create Co-Developer account.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (coDev) => {
    setDeletingId(coDev.id);
    setFormError('');
    try {
      await apiRequest(`/co-developers/dev/${encodeURIComponent(coDev.id)}`, {
        method: 'DELETE',
      });
      setCoDevelopers((prev) => prev.filter((item) => item.id !== coDev.id));
      setConfirmDeleteId(null);
      if (lastCreated?.email === coDev.email) {
        setLastCreated(null);
      }
      showToast?.(`Removed Co-Developer ${coDev.fullName}`);
    } catch (err) {
      showToast?.(err?.message || 'Could not delete Co-Developer.');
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
      {/* Shared Queue & Store Managers Snapshot */}
      <section className="rounded-2xl border border-[#dceae8] bg-white p-5 sm:p-6 shadow-[0_6px_24px_-16px_rgba(15,23,42,0.16)]">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div>
            <h2 className="text-sm sm:text-base font-bold text-slate-900">
              Co-Developer Responsibilities
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Co-Developers verify general user freelancers (Government ID vault) and add Store Managers who upload new catalog items.
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#f4fbfa] border border-[#cfe4e1] text-[11px] font-semibold text-[#2f7572]">
            <Building2 className="w-3.5 h-3.5" />
            <span>Govt ID + Managers</span>
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
          <div className="rounded-xl bg-amber-50/90 border border-amber-200/80 py-3 px-2">
            <p className="text-lg sm:text-xl font-bold text-amber-800 tabular-nums">
              {queueCounts.pending}
            </p>
            <p className="text-[10px] sm:text-[11px] font-semibold uppercase tracking-wider text-amber-700">
              Pending IDs
            </p>
          </div>
          <div className="rounded-xl bg-blue-50/90 border border-blue-200/80 py-3 px-2">
            <p className="text-lg sm:text-xl font-bold text-blue-800 tabular-nums">
              {queueCounts.verified}
            </p>
            <p className="text-[10px] sm:text-[11px] font-semibold uppercase tracking-wider text-blue-700">
              Verified Users
            </p>
          </div>
          <div className="rounded-xl bg-rose-50/90 border border-rose-200/80 py-3 px-2">
            <p className="text-lg sm:text-xl font-bold text-rose-800 tabular-nums">
              {queueCounts.rejected}
            </p>
            <p className="text-[10px] sm:text-[11px] font-semibold uppercase tracking-wider text-rose-700">
              Rejected
            </p>
          </div>
          <div className="rounded-xl bg-[#ebf6f5] border border-[#cde4e1] py-3 px-2">
            <p className="text-lg sm:text-xl font-bold text-[#2f7572] tabular-nums">
              {managerCount}
            </p>
            <p className="text-[10px] sm:text-[11px] font-semibold uppercase tracking-wider text-[#2f7572]">
              Store Managers
            </p>
          </div>
        </div>
      </section>

      {/* Add Co-Developer Form Card */}
      <section className="rounded-2xl border border-[#dceae8] bg-white p-5 sm:p-7 shadow-[0_6px_24px_-16px_rgba(15,23,42,0.16)]">
        <div className="flex flex-wrap items-start justify-between gap-3 pb-4 mb-5 border-b border-[#edf3f2]">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#ebf6f5] border border-[#cde4e1] text-[#2f7572] flex items-center justify-center shrink-0">
              <UserCheck className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-slate-900">
                Add Co-Developer
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                Co-Developers get full frontend access plus the Co-Developer Portal in their account menu.
              </p>
            </div>
          </div>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#fffbe8] border border-[#f2dc88] text-[11px] font-semibold text-[#9a7000]">
            <VerifiedBadge variant="staff" size="xs" />
            <span>Premium Yellow Badge</span>
          </span>
        </div>

        {formError && (
          <div
            role="alert"
            className="mb-5 p-4 rounded-xl border border-rose-200 bg-rose-50/90 flex items-start gap-3 text-xs sm:text-sm text-rose-800"
          >
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
            <div className="space-y-0.5">
              <p className="font-semibold">Cannot create Co-Developer</p>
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
                  Co-Developer created for {lastCreated.fullName}
                </p>
                <p className="text-xs text-emerald-800 mt-0.5">
                  Share these login details. After signing in, they can open <strong>Co-Developer Portal</strong> directly from their Account Menu. Password is only shown once.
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
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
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
                placeholder="e.g. Priya Verma"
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
                placeholder="codev@fyvora.in"
                className={inputClass}
              />
            </div>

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
                {submitting ? 'Creating Account...' : 'Create Co-Developer'}
              </span>
            </button>
          </div>
        </form>
      </section>

      {/* Active Co-Developers List */}
      <section className="rounded-2xl border border-[#dceae8] bg-white p-5 sm:p-7 shadow-[0_6px_24px_-16px_rgba(15,23,42,0.16)]">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-4 mb-4 border-b border-[#edf3f2]">
          <div>
            <h2 className="text-base sm:text-lg font-bold text-slate-900">
              Active Co-Developers
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Each Co-Developer verifies User Government IDs and can add Store Managers.
            </p>
          </div>
          <span className="px-2.5 py-1 rounded-full bg-[#ebf6f5] text-[#2f7572] text-xs font-semibold tabular-nums">
            {coDevelopers.length}{' '}
            {coDevelopers.length === 1 ? 'Co-Developer' : 'Co-Developers'}
          </span>
        </div>

        {loading ? (
          <div className="py-12 flex flex-col items-center justify-center gap-2 text-slate-500 text-sm">
            <Loader2 className="w-5 h-5 animate-spin text-[#2f7572]" />
            <span>Loading Co-Developers...</span>
          </div>
        ) : coDevelopers.length === 0 ? (
          <div className="py-12 text-center space-y-2">
            <Store className="w-8 h-8 text-[#5cbdb9] mx-auto" />
            <p className="text-sm font-semibold text-slate-700">
              No Co-Developers added yet
            </p>
            <p className="text-xs text-slate-500">
              Create your first Co-Developer using the form above.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {coDevelopers.map((coDev) => {
              const isConfirming = confirmDeleteId === coDev.id;
              const isDeleting = deletingId === coDev.id;

              return (
                <div
                  key={coDev.id}
                  className="rounded-xl border border-[#dceae8] bg-[#fafdfd] p-4 space-y-3 flex flex-col"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-full bg-[#2f7572] text-white font-bold text-sm flex items-center justify-center shrink-0">
                        {(coDev.fullName?.trim()?.[0] || 'C').toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <h3 className="text-sm font-bold text-slate-900 truncate inline-flex items-center gap-1.5">
                          <span className="truncate">{coDev.fullName}</span>
                          <VerifiedBadge variant="staff" size="xs" title="Co-Developer" />
                        </h3>
                        <p className="text-xs text-slate-500 truncate">
                          {coDev.email}
                        </p>
                        <p className="text-[11px] font-semibold text-[#2f7572] mt-1 inline-flex items-center gap-1">
                          <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                          <span>User Verifier & Manager Admin</span>
                        </p>
                      </div>
                    </div>
                    <span className="px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[10px] font-semibold uppercase tracking-wider shrink-0">
                      {coDev.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2 pt-2 border-t border-[#e6f0ee] text-xs">
                    <div className="rounded-lg bg-white border border-[#e6f0ee] px-3 py-2">
                      <span className="text-slate-400 block text-[10px] uppercase tracking-wider font-semibold">
                        Added On
                      </span>
                      <span className="font-semibold text-slate-800">
                        {formatShortDate(coDev.createdAt)}
                      </span>
                    </div>
                    <div className="rounded-lg bg-white border border-[#e6f0ee] px-3 py-2">
                      <span className="text-slate-400 block text-[10px] uppercase tracking-wider font-semibold">
                        Last Login
                      </span>
                      <span className="font-semibold text-slate-800">
                        {formatShortDate(coDev.lastLoginAt)}
                      </span>
                    </div>
                  </div>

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
                          onClick={() => handleDelete(coDev)}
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
                        onClick={() => setConfirmDeleteId(coDev.id)}
                        className="px-3 py-1.5 rounded-lg border border-[#ebd2d6] bg-white hover:bg-rose-50 text-rose-700 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Remove Co-Developer</span>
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
