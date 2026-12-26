'use client';

import React from 'react';
import ErrorPageView from '@/components/common/ErrorPageView';
import './globals.css';

export default function GlobalError({ error, reset }) {
  return (
    <html lang="en">
      <head>
        <title>Something went wrong | FYVORA</title>
      </head>
      <body className="font-sans bg-white text-slate-800 antialiased">
        <ErrorPageView
          code="500"
          title="Unable to load page"
          description="An unexpected error interrupted the application. Please try again or reload from the homepage."
          reference={error?.digest || null}
          primaryAction={{ label: 'Try Again', onClick: () => reset?.() }}
          secondaryAction={{
            label: 'Back to Home',
            href: '/',
            hardNavigate: true,
          }}
          standalone
        />
      </body>
    </html>
  );
}
