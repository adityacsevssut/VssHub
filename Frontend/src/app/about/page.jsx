'use client';

import React, { useCallback, useEffect, useState } from 'react';
import AboutFyvoraView from '@/components/about/AboutFyvoraView';
import { useFyvora } from '@/context/FyvoraContext';
import { apiRequest } from '@/lib/apiClient';

export default function AboutPage() {
  const { previousPath, goBack, showToast } = useFyvora();
  const [stats, setStats] = useState({
    activeUsers: null,
    avgRating: null,
    feedbackCount: 0,
  });
  const [statsLoading, setStatsLoading] = useState(true);

  const loadStats = useCallback(
    async ({ notify = false } = {}) => {
      setStatsLoading(true);
      try {
        const res = await apiRequest('/stats/overview', { skipAuthRefresh: true });
        if (res?.data) {
          setStats({
            activeUsers: Number(res.data.activeUsers ?? 0),
            avgRating:
              res.data.avgRating !== null && res.data.avgRating !== undefined
                ? Number(res.data.avgRating)
                : null,
            feedbackCount: Number(res.data.feedbackCount ?? 0),
          });
          if (notify) showToast?.('Live Fyvora stats refreshed');
        }
      } catch {
        if (notify) showToast?.('Could not refresh stats right now.');
      } finally {
        setStatsLoading(false);
      }
    },
    [showToast]
  );

  useEffect(() => {
    loadStats();
  }, [loadStats]);

  const backLabel = previousPath && previousPath !== '/' ? 'Back' : 'Back to Home';

  return (
    <AboutFyvoraView
      goBackHome={() => goBack('/')}
      backLabel={backLabel}
      stats={stats}
      statsLoading={statsLoading}
      onRefreshStats={() => loadStats({ notify: true })}
    />
  );
}
