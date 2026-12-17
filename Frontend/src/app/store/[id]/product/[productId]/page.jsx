'use client';

import React from 'react';
import { useParams } from 'next/navigation';
import ProductRouteContainer from '@/components/store/ProductRouteContainer';

export default function StoreCategoryProductPage() {
  const params = useParams();
  const categorySlug = typeof params?.id === 'string' ? params.id : '';
  const productId =
    typeof params?.productId === 'string' ? params.productId : '';

  return (
    <ProductRouteContainer
      productId={productId}
      fallbackCategorySlug={categorySlug}
      defaultFallback={`/store/${categorySlug || 'gd'}`}
    />
  );
}
