'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import ErrorPageView from '@/components/common/ErrorPageView';

export default function NotFound() {
  const router = useRouter();

  const handleGoBack = () => {
    if (typeof window !== 'undefined' && window.history.length > 1) {
      router.back();
    } else {
      router.push('/');
    }
  };

  return (
    <ErrorPageView
      code="404"
      title="Page not found"
      description="The page you are looking for may have been moved, renamed, or no longer exists."
      primaryAction={{ label: 'Back to Home', href: '/' }}
      secondaryAction={{ label: 'Go Back', onClick: handleGoBack }}
    />
  );
}
