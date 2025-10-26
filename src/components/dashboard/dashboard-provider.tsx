// src/components/dashboard/dashboard-provider.tsx
"use client";

import { useState, useMemo, useEffect, useCallback, type PropsWithChildren } from 'react';
import { useRouter, usePathname, useSearchParams } from 'next/navigation';
import { DashboardContext } from '@/hooks/use-dashboard';
import type { AnalysisMode, DashboardState, RawBusinessData, ActiveView, PremiumTargetState, DashboardActions, ForecastAssumptions, ForecastResult } from '@/lib/types';
import { processDashboardData, processTrendData, loadPremiumTargets, extractFilterOptions } from '@/lib/data';
import { useToast } from '@/hooks/use-toast';
import { calculateForecast } from '@/lib/forecast';
import { isEqual, cloneDeep } from 'lodash';


const TREND_DATA_WINDOW = 12;

export default function DashboardProvider({ children }: PropsWithChildren) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { toast } = useToast();

  const [state, setState] = useState<DashboardState>({
    status: 'initial',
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
    fullYearTrendData: null,
    activeView: 'kpi',
    premiumTargetState: { versions: [], activeVersionId: null, initialVersionId: null },
    forecastAssumptions: undefined,
    forecastResult: null,
    cachedForecastResult: null,
  });

  const setRawData = useCallback((data: RawBusinessData[], fileName: string) => {
    try {
        const dataToStore = { data, fileName, uploadedAt: new Date().toISOString() };
        localStorage.setItem('insurDashData', JSON.stringify(dataToStore));
        toast({
            title: "数据已保存",
            description: `${fileName} 已成功保存到浏览器中。`,
        });
        
        const targetState = loadPremiumTargets();
        const { periods, businessTypes } = extractFilterOptions(data);
        const latestPeriod = periods[0]?.id;
        
        setState(s => ({
          ...s,
          status: 'loading',
          rawData: data,
          periods,
          businessTypes,
          premiumTargetState: targetState,
          currentPeriodId: latestPeriod,
          analysisMode: 'pop',
          selectedBusinessTypes: [],
          activeView: 'kpi',
          error: null,
        }));

    } catch (error) {
        console.error("Failed to save to localStorage", error);
        let description = '无法将数据保存到浏览器。';
        if (error instanceof DOMException && error.name === 'QuotaExceededError') {
            description = '存储空间已满。您的CSV文件可能太大了。';
        }
        toast({
            variant: "destructive",
            title: "保存失败",
            description,
        });
    }
  }, [toast]);


  const reset = useCallback(() => {
    localStorage.removeItem('insurDashData');
    localStorage.removeItem('insurDashPremiumTargets');
    localStorage.removeItem('forecastAssumptions');
    localStorage.removeItem('forecastResult');
    
    setState({
        status: 'initial',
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
        fullYearTrendData: null,
        activeView: 'upload',
        premiumTargetState: { versions: [], activeVersionId: null, initialVersionId: null },
        forecastAssumptions: undefined,
        forecastResult: null,
        cachedForecastResult: null,
    });
    toast({
        title: "数据已清除",
        description: "所有本地存储的仪表盘数据已被移除。",
    });
     router.push('/?view=upload');
  }, [toast, router]);

  const setPeriod = useCallback((periodId: string) => {
    setState(s => ({ ...s, status: 'loading', currentPeriodId: periodId }));
  }, []);

  const setComparePeriod = useCallback((periodId: string) => {
    setState(s => ({ ...s, status: 'loading', comparePeriodId: periodId }));
  }, []);

  const setAnalysisMode = useCallback((mode: AnalysisMode) => {
    setState(s => ({ ...s, status: 'loading', analysisMode: mode }));
  }, []);

  const setSelectedBusinessTypes = useCallback((types: string[]) => {
    setState(s => ({ ...s, status: 'loading', selectedBusinessTypes: types }));
  }, []);

  const setActiveView = useCallback((view: ActiveView, options?: any) => {
      if (view === state.activeView) return;
      setState(s => ({ ...s, activeView: view }));
  }, [state.activeView]);

  const setForecastAssumptions = useCallback((assumptions: ForecastAssumptions) => {
    try {
        const resultWithAssumptions: ForecastResult = {
            ...calculateForecast(state.processedData, assumptions, state.premiumTargetState)!,
            assumptions: cloneDeep(assumptions)
        };
        
        localStorage.setItem('forecastResult', JSON.stringify({
            ...resultWithAssumptions,
            assumptions: {
                ...resultWithAssumptions.assumptions,
                targetDate: resultWithAssumptions.assumptions.targetDate?.toISOString(),
            }
        }));
        
        setState(s => ({ 
            ...s, 
            forecastAssumptions: assumptions, 
            forecastResult: resultWithAssumptions,
            cachedForecastResult: resultWithAssumptions,
            activeView: 'forecast_result' 
        }));

    } catch(e) {
        console.error("Failed to set forecast assumptions or run calculation", e);
        toast({
            variant: "destructive",
            title: "预演失败",
            description: e instanceof Error ? e.message : "无法生成预测报告。",
        });
    }
  }, [state.processedData, state.premiumTargetState, toast]);
  
  const setPremiumTargetState = useCallback((targetState: PremiumTargetState) => {
    try {
        localStorage.setItem('insurDashPremiumTargets', JSON.stringify(targetState));
        setState(s => ({ ...s, status: 'loading', premiumTargetState: targetState }));
        toast({
            title: "保费目标已更新",
            description: "新的年度保费目标已保存并应用。",
        });
    } catch (e) {
         toast({
            variant: "destructive",
            title: "保存失败",
            description: "无法将保费目标保存到浏览器存储。",
        });
    }
  }, [toast]);


  // Effect to process data when filters change
  useEffect(() => {
    // Only process main data if status is loading and not in a forecast view
    if (state.status !== 'loading' || !state.rawData || !state.currentPeriodId || ['forecast', 'forecast_result'].includes(state.activeView)) {
      if (state.status === 'loading') {
          setState(s => ({...s, status: 'ready'}));
      }
      return;
    }
    
    if (['targets', 'upload'].includes(state.activeView)) {
        setState(s => ({ ...s, status: 'ready' }));
        return;
    }

    const { rawData, currentPeriodId, analysisMode, selectedBusinessTypes, periods, premiumTargetState } = state;
    
    let compareId = state.comparePeriodId;
    if (analysisMode !== 'comparison' || !compareId) {
        const currentIdx = periods.findIndex(p => p.id === currentPeriodId);
        compareId = periods[currentIdx + 1]?.id || periods[0].id;
    }
    
    if (!compareId) compareId = currentPeriodId;

    try {
      const trendData = processTrendData(rawData, currentPeriodId, selectedBusinessTypes, premiumTargetState, TREND_DATA_WINDOW);
      const fullYearTrendData = processTrendData(rawData, currentPeriodId, selectedBusinessTypes, premiumTargetState, 'all');

      const pData = processDashboardData(rawData, currentPeriodId, compareId, selectedBusinessTypes, analysisMode, premiumTargetState);
      
      if (analysisMode === 'pop' && !pData.popSummary) {
         toast({
            title: "无法进行当周分析",
            description: "当前周期历史数据不足，已自动切换至“年累计”模式。",
            variant: "default"
         });
         const ytdData = processDashboardData(rawData, currentPeriodId, compareId, selectedBusinessTypes, 'ytd', premiumTargetState);
         setState(s => ({ ...s, analysisMode: 'ytd', processedData: ytdData, trendData, fullYearTrendData, status: 'ready'}));
         return;
      }
      
      setState(s => ({ ...s, processedData: pData, trendData, fullYearTrendData, status: 'ready' }));
    } catch (e) {
      const errorMessage = e instanceof Error ? e.message : "未知的处理错误";
      console.error("Error during data processing:", e);
      toast({
        variant: "destructive",
        title: "数据处理异常",
        description: `计算指标时发生错误: ${errorMessage}`,
      });
      setState(s => ({ ...s, error: `数据处理失败: ${errorMessage}`, status: 'error' }));
    }
  }, [state.status, state.rawData, state.currentPeriodId, state.comparePeriodId, state.analysisMode, state.selectedBusinessTypes, state.activeView, state.periods, state.premiumTargetState, toast]);


  // Effect to sync state to URL
  useEffect(() => {
    if (state.status !== 'ready' || !state.currentPeriodId) return;
    
    const newParams = new URLSearchParams();
    const { currentPeriodId, comparePeriodId, analysisMode, selectedBusinessTypes, activeView } = state;
    
    if (state.rawData && !['targets', 'forecast', 'forecast_result', 'upload'].includes(activeView)) {
        newParams.set('p', currentPeriodId);
        newParams.set('m', analysisMode);
        if (analysisMode === 'comparison' && comparePeriodId) {
          newParams.set('cp', comparePeriodId);
        }
        selectedBusinessTypes.forEach(bt => newParams.append('bt', bt));
    }
    
    if(activeView !== 'kpi') {
      newParams.set('view', activeView);
    } else {
      newParams.delete('view');
    }
    
    const newSearch = newParams.toString();
    const currentSearch = searchParams.toString();
    
    if (newSearch !== currentSearch) {
      router.push(`${pathname}?${newSearch}`, { scroll: false });
    }
  }, [state.status, state.currentPeriodId, state.comparePeriodId, state.analysisMode, state.selectedBusinessTypes, state.activeView, state.rawData, pathname, router, searchParams]);

  const contextValue = useMemo(() => {
    const actions: Omit<DashboardActions, 'setActiveSubView'> = {
        setPeriod,
        setComparePeriod,
        setAnalysisMode,
        setSelectedBusinessTypes,
        setActiveView,
        setForecastAssumptions,
        setPremiumTargetState,
        setRawData,
        reset,
        setState,
    };
    return { ...state, ...actions };
  }, [state, reset, setRawData, setPeriod, setComparePeriod, setAnalysisMode, setSelectedBusinessTypes, setActiveView, setForecastAssumptions, setPremiumTargetState]);

  return (
    <DashboardContext.Provider value={contextValue as DashboardState & DashboardActions}>
      {children}
    </DashboardContext.Provider>
  );
}
