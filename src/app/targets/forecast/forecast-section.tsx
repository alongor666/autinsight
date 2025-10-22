// src/app/targets/forecast/forecast-section.tsx
"use client";

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import ForecastAssumptionsComponent from './forecast-assumptions';
import type { ForecastAssumptions as ForecastAssumptionsType } from '@/lib/types';
import { endOfMonth } from 'date-fns';
import { useToast } from '@/hooks/use-toast';

const getDefaultAssumptions = (): ForecastAssumptionsType => ({
    targetDate: undefined,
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


export default function ForecastSection() {
    const router = useRouter();
    const { toast } = useToast();
    const [assumptions, setAssumptions] = useState<ForecastAssumptionsType>(getDefaultAssumptions());

    const handleSubmit = () => {
        try {
            // Serialize date as ISO string for localStorage
            const assumptionsToStore = {
                ...assumptions,
                targetDate: assumptions.targetDate?.toISOString()
            };
            localStorage.setItem('forecastAssumptions', JSON.stringify(assumptionsToStore));
            router.push('/forecast');
        } catch (e) {
            console.error("Failed to save assumptions to localStorage", e);
            toast({
                variant: 'destructive',
                title: '无法保存假设',
                description: '无法将预演假设保存到浏览器存储中。'
            });
        }
    };
    
    const handleReset = () => {
        setAssumptions(getDefaultAssumptions());
        toast({
            title: '假设已重置',
            description: '所有预演配置已恢复为默认值。'
        });
    }

    return (
        <ForecastAssumptionsComponent
            assumptions={assumptions}
            onAssumptionsChange={setAssumptions}
            onSubmit={handleSubmit}
            onReset={handleReset}
        />
    );
}
