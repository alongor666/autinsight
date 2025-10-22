// src/app/targets/forecast/forecast-section.tsx
"use client";

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import ForecastAssumptionsComponent from './forecast-assumptions';
import type { ForecastAssumptions as ForecastAssumptionsType } from '@/lib/types';
import { endOfMonth } from 'date-fns';

export default function ForecastSection() {
    const router = useRouter();
    const [assumptions, setAssumptions] = useState<ForecastAssumptionsType>({
        targetDate: endOfMonth(new Date()),
        premiumForecastLogic: 'continue_progress',
        dailyPlatformPremium: 0,
        premiumBreakdownLogic: 'ytd_share',
        earnedPremiumForecastLogic: 'current_rate',
        userDefinedEarnedPremiumRatio: null,
        expenseForecastLogic: 'current_rate',
        userDefinedExpenseRatio: null,
        lossForecastLogic: 'current_rate',
        userDefinedLossRatio: null,
    });

    const handleSubmit = () => {
        try {
            localStorage.setItem('forecastAssumptions', JSON.stringify(assumptions));
            router.push('/forecast');
        } catch (e) {
            console.error("Failed to save assumptions to localStorage", e);
            // Optionally, show a toast notification to the user
        }
    };

    return (
        <ForecastAssumptionsComponent
            assumptions={assumptions}
            onAssumptionsChange={setAssumptions}
            onSubmit={handleSubmit}
        />
    );
}
