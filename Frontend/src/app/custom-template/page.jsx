'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function CustomTemplateRedirectPage() {
  const router = useRouter();

  useEffect(() => {
    router.replace('/#custom-template-section');
  }, [router]);

  return null;
}
