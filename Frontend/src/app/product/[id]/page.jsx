'use client';

import React from 'react';
import { useParams } from 'next/navigation';
import ProductRouteContainer from '@/components/store/ProductRouteContainer';

export default function ProductPage() {
  const params = useParams();
  const productId = typeof params?.id === 'string' ? params.id : '';

  return (
    <ProductRouteContainer
      productId={productId}
      defaultFallback="/#services-section"
    />
  );
}
