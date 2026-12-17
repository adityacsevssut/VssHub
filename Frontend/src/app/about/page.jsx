'use client';

import React from 'react';
import AboutFyvoraView from '@/components/about/AboutFyvoraView';
import { useFyvora } from '@/context/FyvoraContext';

export default function AboutPage() {
  const { previousPath, goBack } = useFyvora();

  const backLabel = previousPath && previousPath !== '/' ? 'Back' : 'Back to Home';

  return (
    <AboutFyvoraView
      goBackHome={() => goBack('/')}
      backLabel={backLabel}
    />
  );
}
