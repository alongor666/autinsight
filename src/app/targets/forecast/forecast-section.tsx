// src/app/targets/forecast/forecast-section.tsx
"use client";

import React, { useState } from 'react';
import ForecastAssumptions from './forecast-assumptions';
import ForecastResultTable from './forecast-result-table';
import type { ForecastAssumptions as ForecastAssumptionsType } from '@/lib/types';
import useForecast from '@/hooks/use-forecast';

export default function ForecastSection() {
    const [assumptions, setAssumptions] = useState<ForecastAssumptionsType>({
        targetDate: undefined,
        premiumForecastLogic: 'continue_progress',
        dailyPlatformPremium: 0,
        premiumBreakdownLogic: 'ytd_share',
    });

    const forecastResult = useForecast(assumptions);

    return (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-1">
                <ForecastAssumptions
                    assumptions={assumptions}
                    onAssumptionsChange={setAssumptions}
                />
            </div>
            <div className="lg:col-span-2">
                <ForecastResultTable result={forecastResult} />
            </div>
        </div>
    );
}
