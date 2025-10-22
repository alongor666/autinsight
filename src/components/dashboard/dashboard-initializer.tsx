// src/components/dashboard/dashboard-initializer.tsx
"use client";

import { useEffect } from 'react';
import { useSearchParams, usePathname } from 'next/navigation';
import { useDashboard } from '@/hooks/use-dashboard';
import type { AnalysisMode, ActiveView, RawBusinessData, PremiumTargetState } from '@/lib/types';
import { loadPremiumTargets } from '@/lib/data';
import { useToast } from '@/hooks/use-toast';

const viewFromPathname = (pathname: string): ActiveView => {
    if (pathname.startsWith('/targets')) return 'targets';
    if (pathname.startsWith('/thematic')) return 'thematic';
    if (pathname.startsWith('/multi-dimensional')) return 'multi-dimensional';
    return 'kpi';
}

/**
 * A client-side component responsible for all client-side effects,
 * like loading data from localStorage and syncing URL params.
 * It acts as a bridge between the browser environment and the pure DashboardContext.
 */
export default function DashboardInitializer() {
  const { initialize, status } = useDashboard();
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const { toast } = useToast();

  useEffect(() => {
    // This effect runs only once when the component mounts.
    // It is responsible for the initial data loading from localStorage.
    if (status !== 'initial') return;

    try {
      const storedDataString = localStorage.getItem('insurDashData');
      const loadedTargetState = loadPremiumTargets();
      
      let rawData: RawBusinessData[] | null = null;
      if (storedDataString) {
        const storedData = JSON.parse(storedDataString);
        const data: RawBusinessData[] = storedData.data;
        if (data && Array.isArray(data) && data.length > 0) {
           rawData = data;
        }
      }
      
      const viewFromUrl = searchParams.get('view') as ActiveView;
      const activeView: ActiveView = viewFromUrl || 'kpi';


      const params = {
        p: searchParams.get('p') || undefined,
        cp: searchParams.get('cp') || undefined,
        m: (searchParams.get('m') as AnalysisMode) || undefined,
        bt: searchParams.getAll('bt') || undefined,
        view: activeView,
      };
      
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
      // If something fails, we still initialize, but with null data.
      initialize(null, loadPremiumTargets(), { view: 'kpi' });
    }
  // We ONLY want this to run once on mount.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // This component does not render anything to the DOM.
  return null;
}
