'use client';

import React, { useEffect } from 'react';
import ErrorPageView from '@/components/common/ErrorPageView';

export default function RouteError({ error, reset }) {
  useEffect(() => {
    if (error && process.env.NODE_ENV !== 'production') {
      // eslint-disable-next-line no-console
      console.error('Route error boundary caught:', error);
    }
  }, [error]);

  return (
    <ErrorPageView
      code="500"
      title="Something went wrong"
      description="We could not load this page right now. Try again, or return to the homepage."
      reference={error?.digest || null}
      primaryAction={{ label: 'Try Again', onClick: () => reset?.() }}
      secondaryAction={{ label: 'Back to Home', href: '/' }}
    />
  );
}
