// src/components/dashboard/dashboard-initializer.tsx
"use client";

import { useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import { useDashboard } from '@/hooks/use-dashboard';
import type { AnalysisMode, ActiveView } from '@/lib/types';

/**
 * A client-side component responsible for initializing the dashboard state
 * from URL search parameters. It acts as a bridge between the URL and the
 * DashboardContext.
 */
export default function DashboardInitializer() {
  const { initializeFromUrl, status } = useDashboard();
  const searchParams = useSearchParams();

  useEffect(() => {
    // This effect runs only once when the component mounts and the dashboard status is 'loading'.
    // It reads the URL and passes the parameters to the context to initialize the state.
    if (status === 'loading') {
      const params = {
        p: searchParams.get('p') || undefined,
        cp: searchParams.get('cp') || undefined,
        m: (searchParams.get('m') as AnalysisMode) || undefined,
        bt: searchParams.getAll('bt') || undefined,
        view: (searchParams.get('view') as ActiveView) || undefined,
      };
      initializeFromUrl(params);
    }
    // We ONLY want this to run when the status changes to loading.
    // The initializeFromUrl function is memoized with useCallback in the provider.
  }, [status, initializeFromUrl, searchParams]);

  // This component does not render anything to the DOM.
  return null;
}
