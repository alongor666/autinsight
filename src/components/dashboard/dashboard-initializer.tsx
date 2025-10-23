// src/components/dashboard/dashboard-initializer.tsx
"use client";

import { useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import { useDashboard } from '@/hooks/use-dashboard';
import type { AnalysisMode, ActiveView, RawBusinessData, PremiumTargetState, ActiveSubView } from '@/lib/types';
import { loadPremiumTargets, extractFilterOptions } from '@/lib/data';
import { useToast } from '@/hooks/use-toast';

/**
 * A client-side component responsible for all client-side effects,
 * like loading data from localStorage and syncing URL params.
 * It acts as a bridge between the browser environment and the pure DashboardContext.
 */
export default function DashboardInitializer() {
  const { initialize, status } = useDashboard();
  const searchParams = useSearchParams();
  const { toast } = useToast();

  useEffect(() => {
    // This effect runs only once when the component mounts.
    // It is responsible for the initial data loading from localStorage.
    if (status !== 'initial') return;

    try {
      const storedDataString = localStorage.getItem('insurDashData');
      const loadedTargetState = loadPremiumTargets();
      
      let rawData: RawBusinessData[] | null = null;
      let latestPeriodIdFromData: string | undefined = undefined;

      if (storedDataString) {
        const storedData = JSON.parse(storedDataString);
        const data: RawBusinessData[] = storedData.data;
        if (data && Array.isArray(data) && data.length > 0) {
           rawData = data;
           // Extract latest period directly here for fallback.
           const { periods } = extractFilterOptions(rawData);
           latestPeriodIdFromData = periods[0]?.id;
        }
      }
      
      const viewFromUrl = searchParams.get('view') as ActiveView || 'kpi';
      const subViewFromUrl = searchParams.get('subView') as ActiveSubView || 'settings';
      
      const params = {
        // **CORE FIX**: If URL param is missing, use the latest period from the data as a fallback.
        p: searchParams.get('p') || latestPeriodIdFromData,
        cp: searchParams.get('cp') || undefined,
        // **CORE FIX**: Default to 'pop' mode if URL param is missing.
        m: (searchParams.get('m') as AnalysisMode) || 'pop',
        bt: searchParams.getAll('bt') || [],
        view: viewFromUrl,
        subView: subViewFromUrl,
      };
      
      // If there's no data, default to the upload view unless another view is specified
      if (!rawData && !params.view) {
        params.view = 'upload';
      }

      // Initialize the provider with all data found
      initialize(rawData, loadedTargetState, params);

    } catch (e) {
      console.error("Failed to load or parse data from localStorage", e);
      localStorage.removeItem('insurDashData');
      toast({
        variant: 'destructive',
        title: '数据加载失败',
        description: '无法加载本地数据，它可能已损坏。请尝试重新上传。'
      })
      // If something fails, initialize with upload view.
      initialize(null, loadPremiumTargets(), { view: 'upload' });
    }
  // We ONLY want this to run once on mount.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // This component does not render anything to the DOM.
  return null;
}
