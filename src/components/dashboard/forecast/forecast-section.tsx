// src/components/dashboard/forecast/forecast-section.tsx
"use client";

import React, { useState, useEffect } from 'react';
import ForecastAssumptionsComponent from './forecast-assumptions';
import type { ForecastAssumptions as ForecastAssumptionsType } from '@/lib/types';
import { useToast } from '@/hooks/use-toast';
import { useDashboard } from '@/hooks/use-dashboard';

const getDefaultAssumptions = (): ForecastAssumptionsType => ({
    targetDate: undefined,
    premiumForecastLogic: 'continue_progress',
    dailyPlatformPremium: 0,
    premiumBreakdownLogic: 'ytd_share',
    earnedPremiumForecastLogic: undefined,
    userDefinedEarnedPremiumRatio: null,
    userDefinedEarnedPremiumByBiz: {},
    expenseForecastLogic: undefined,
    userDefinedExpenseRatio: null,
    userDefinedExpenseByBiz: {},
    lossForecastLogic: undefined,
    userDefinedLossRatio: null,
    userDefinedLossByBiz: {},
});


export default function ForecastSection() {
    const { processedData, setForecastAssumptions, setActiveView } = useDashboard();
    const { toast } = useToast();
    const [assumptions, setAssumptions] = useState<ForecastAssumptionsType>(() => {
        if (typeof window !== 'undefined') {
            const savedAssumptions = localStorage.getItem('forecastAssumptions');
            if (savedAssumptions) {
                try {
                    const parsed = JSON.parse(savedAssumptions);
                    // Rehydrate date object
                    if (parsed.targetDate) {
                        parsed.targetDate = new Date(parsed.targetDate);
                    }
                    return { ...getDefaultAssumptions(), ...parsed };
                } catch (e) {
                    console.error("Failed to parse saved forecast assumptions", e);
                }
            }
        }
        return getDefaultAssumptions();
    });

    const handleSubmit = () => {
        if (!assumptions.targetDate) {
            toast({
                variant: 'destructive',
                title: '缺少配置',
                description: '请先设定预演目标日期。',
            });
            return;
        }
        setForecastAssumptions(assumptions);
        setActiveView('forecast');
    };
    
    const handleReset = () => {
        const defaults = getDefaultAssumptions();
        setAssumptions(defaults);
        localStorage.removeItem('forecastAssumptions');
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
            processedData={processedData}
        />
    );
}