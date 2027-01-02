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
    // Keep single-flight guard so React 18 StrictMode doesn't exchange the single-use PKCE code twice.
    // Do NOT cancel navigation via an `active` flag on StrictMode's simulated unmount or the loader hangs forever.
    if (handledRef.current) return;
    handledRef.current = true;

    let target = '/';
    (async () => {
      try {
        const { accessToken, redirectAfter, accountType } =
          await completeSupabaseGoogleCallback();
        const ok = await completeGoogleLogin(accessToken, accountType);
        target = ok ? redirectAfter || '/' : '/';
      } catch (err) {
        showToast(
          err?.message || 'We could not complete Google Sign-In. Please try again.'
        );
        target = '/';
      } finally {
        router.replace(target);
      }
    })();
    // Run once on callback arrival
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return <FyvoraLoader fullScreen />;
}
