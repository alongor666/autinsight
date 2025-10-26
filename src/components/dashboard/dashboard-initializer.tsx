// src/components/dashboard/dashboard-initializer.tsx
"use client";

import { useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import { useDashboard } from '@/hooks/use-dashboard';
import type { AnalysisMode, ActiveView, RawBusinessData, PremiumTargetState, ForecastResult } from '@/lib/types';
import { loadPremiumTargets, extractFilterOptions } from '@/lib/data';
import { useToast } from '@/hooks/use-toast';

/**
 * A client-side component responsible for all client-side effects,
 * like loading data from localStorage and syncing URL params.
 * This is now the SOLE authority for setting the initial state of the application.
 */
export default function DashboardInitializer() {
  // We get the full setState function to perform a single, atomic state update.
  const { setState, status } = useDashboard();
  const searchParams = useSearchParams();
  const { toast } = useToast();

  useEffect(() => {
    // This effect runs only ONCE when the component mounts.
    if (status !== 'initial') return;

    try {
      const storedDataString = localStorage.getItem('insurDashData');
      const loadedTargetState = loadPremiumTargets();
      const cachedForecastString = localStorage.getItem('forecastResult');
      
      let rawData: RawBusinessData[] | null = null;
      let latestPeriodIdFromData: string | undefined = undefined;
      let cachedForecastResult: ForecastResult | null = null;

      if (storedDataString) {
        const storedData = JSON.parse(storedDataString);
        const data: RawBusinessData[] = storedData.data;
        if (data && Array.isArray(data) && data.length > 0) {
           rawData = data;
           const { periods } = extractFilterOptions(rawData);
           latestPeriodIdFromData = periods[0]?.id;
        }
      }
      
      if (cachedForecastString) {
          const parsed = JSON.parse(cachedForecastString);
          if (parsed && parsed.assumptions?.targetDate) {
              parsed.assumptions.targetDate = new Date(parsed.assumptions.targetDate);
              cachedForecastResult = parsed;
          }
      }

      const viewFromUrl = searchParams.get('view') as ActiveView || 'kpi';
      
      const params = {
        p: searchParams.get('p') || latestPeriodIdFromData,
        cp: searchParams.get('cp') || undefined,
        m: (searchParams.get('m') as AnalysisMode) || 'pop',
        bt: searchParams.getAll('bt') || [],
        view: viewFromUrl,
      };
      
      // If there's no data, default to the upload view
      if (!rawData) {
        // Set a clean initial state for upload
        setState({
            status: 'initial',
            activeView: 'upload',
            rawData: null,
            error: null,
            periods: [],
            businessTypes: [],
            currentPeriodId: null,
            comparePeriodId: null,
            analysisMode: 'pop',
            selectedBusinessTypes: [],
            processedData: null,
            trendData: null,
            premiumTargetState: loadedTargetState,
            forecastAssumptions: undefined,
            forecastResult: null,
            cachedForecastResult: null,
        });
        return;
      }
      
      // If we have data, perform one single, atomic state update.
      const { periods, businessTypes } = extractFilterOptions(rawData);
      const latestPeriod = periods[0]?.id;
      const previousPeriod = periods[1]?.id || latestPeriod;

      setState({
          status: 'loading', // This will trigger the data processing effect in the provider
          rawData: rawData,
          periods,
          businessTypes,
          premiumTargetState: loadedTargetState,
          currentPeriodId: params.p || latestPeriod,
          comparePeriodId: params.cp || previousPeriod,
          analysisMode: params.m || 'pop',
          selectedBusinessTypes: params.bt || [],
          activeView: params.view,
          processedData: null, // Ensure processed data is cleared
          trendData: null,
          error: null,
          forecastAssumptions: cachedForecastResult?.assumptions,
          forecastResult: null,
          cachedForecastResult: cachedForecastResult,
      });

    } catch (e) {
      console.error("Failed to load or parse data from localStorage", e);
      localStorage.removeItem('insurDashData');
      localStorage.removeItem('forecastResult');
      toast({
        variant: 'destructive',
        title: '数据加载失败',
        description: '无法加载本地数据，它可能已损坏。请尝试重新上传。'
      })
      // If something fails, reset to a clean upload state.
       setState({
            status: 'initial',
            activeView: 'upload',
            rawData: null,
            error: null,
            periods: [],
            businessTypes: [],
            currentPeriodId: null,
            comparePeriodId: null,
            analysisMode: 'pop',
            selectedBusinessTypes: [],
            processedData: null,
            trendData: null,
            premiumTargetState: loadPremiumTargets(),
            forecastAssumptions: undefined,
            forecastResult: null,
            cachedForecastResult: null,
        });
    }
  // We ONLY want this to run once on mount.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // This component does not render anything to the DOM.
  return null;
}
