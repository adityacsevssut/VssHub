'use client';

import React from 'react';
import { useParams } from 'next/navigation';
import ProductRouteContainer from '@/components/store/ProductRouteContainer';

export default function ShopProductPage() {
  const params = useParams();
  const productId =
    typeof params?.productId === 'string' ? params.productId : '';

  return (
    <ProductRouteContainer
      productId={productId}
      defaultFallback="/shop"
    />
  );
}
