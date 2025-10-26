// src/hooks/use-forecast.ts
"use client";

import { useMemo } from 'react';
import { useDashboard } from './use-dashboard';
import { calculateForecast } from '@/lib/forecast';
import type { ForecastResult, ForecastAssumptions } from '@/lib/types';


function useForecast(assumptions: ForecastAssumptions | null): ForecastResult | null {
    const { processedData, premiumTargetState } = useDashboard();

    return useMemo<ForecastResult | null>(() => {
        return calculateForecast(processedData, assumptions, premiumTargetState);
    }, [processedData, assumptions, premiumTargetState]);
}

export default useForecast;
