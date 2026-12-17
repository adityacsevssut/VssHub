'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function StoreRedirectPage() {
  const router = useRouter();

  useEffect(() => {
    router.replace('/#services-section');
  }, [router]);

  return null;
}
