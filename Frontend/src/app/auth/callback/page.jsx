'use client';

import React, { useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import FyvoraLoader from '@/components/loaders/FyvoraLoader';
import { useFyvora } from '@/context/FyvoraContext';
import { completeSupabaseGoogleCallback } from '@/lib/supabaseAuth';

export default function AuthCallbackPage() {
  const router = useRouter();
  const { completeGoogleLogin, showToast } = useFyvora();
  const handledRef = useRef(false);

  useEffect(() => {
    if (handledRef.current) return;
    handledRef.current = true;

    let active = true;
    (async () => {
      try {
        const { accessToken, redirectAfter } =
          await completeSupabaseGoogleCallback();
        const ok = await completeGoogleLogin(accessToken);
        if (!active) return;
        router.replace(ok ? redirectAfter || '/' : '/');
      } catch (err) {
        if (!active) return;
        showToast(err?.message || 'Google Sign-In failed. Please try again.');
        router.replace('/');
      }
    })();

    return () => {
      active = false;
    };
    // Run once on callback arrival
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return <FyvoraLoader fullScreen />;
}
