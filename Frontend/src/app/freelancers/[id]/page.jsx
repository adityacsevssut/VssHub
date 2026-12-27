'use client';

import React, { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import BackButton from '@/components/common/BackButton';
import FreelancerDetailsView from '@/components/store/FreelancerDetailsView';
import { useFyvora } from '@/context/FyvoraContext';
import { apiRequest } from '@/lib/apiClient';

export default function FreelancerDetailsPage() {
  const params = useParams();
  const freelancerId = typeof params?.id === 'string' ? params.id : '';
  const {
    freelancers,
    previousPath,
    goBack,
    isFreelancerAccount,
    freelancerChatBlockedMsg,
    openMessageFreelancer,
    showToast,
  } = useFyvora();

  const cachedFreelancer = freelancers.find((f) => f.id === freelancerId) || null;
  const [freelancer, setFreelancer] = useState(cachedFreelancer);
  const [loading, setLoading] = useState(!cachedFreelancer);

  useEffect(() => {
    if (!freelancerId) {
      setLoading(false);
      return undefined;
    }

    let cancelled = false;
    apiRequest(`/freelancers/${encodeURIComponent(freelancerId)}`, {
      skipAuthRefresh: true,
    })
      .then((res) => {
        if (cancelled) return;
        const apiProfile = res?.data?.freelancer || null;
        if (apiProfile) {
          setFreelancer(apiProfile);
        } else if (!cachedFreelancer) {
          setFreelancer(null);
        }
      })
      .catch((err) => {
        if (cancelled) return;
        if (err?.status === 404) {
          setFreelancer(null);
        } else if (!cachedFreelancer) {
          showToast?.('Could not load freelancer details right now.');
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [freelancerId]);

  const backLabel = previousPath && previousPath !== '/' ? 'Back' : 'Back to Home';

  if (loading) {
    return (
      <main className="flex-1 bg-white">
        <div className="bg-[#ebf6f5] border-b border-[#dceae8]">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 py-4 sm:py-5">
            <BackButton onClick={() => goBack('/')} label={backLabel} />
          </div>
        </div>
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 lg:gap-12 animate-pulse">
            <div className="lg:col-span-5 aspect-[4/5] rounded-xl bg-[#ebf6f5]" />
            <div className="lg:col-span-7 space-y-4">
              <div className="h-3 w-28 rounded bg-[#ebf6f5]" />
              <div className="h-7 w-56 rounded bg-slate-100" />
              <div className="h-4 w-40 rounded bg-[#ebf6f5]" />
              <div className="h-48 w-full rounded-lg bg-slate-50 border border-slate-100 mt-6" />
            </div>
          </div>
        </div>
      </main>
    );
  }

  if (!freelancer) {
    return (
      <main className="flex-1 py-16 px-4 text-center bg-white">
        <div className="max-w-md mx-auto space-y-4">
          <h1 className="text-xl font-bold text-[#2f7572]">
            Freelancer Not Found
          </h1>
          <BackButton onClick={() => goBack('/')} label={backLabel} />
        </div>
      </main>
    );
  }

  return (
    <FreelancerDetailsView
      freelancer={freelancer}
      backLabel={backLabel}
      goBack={() => goBack('/')}
      isFreelancerAccount={isFreelancerAccount}
      freelancerChatBlockedMsg={freelancerChatBlockedMsg}
      onRequestProject={openMessageFreelancer}
      showToast={showToast}
    />
  );
}
