// src/components/dashboard/forecast/forecast-section.tsx
"use client";

import React, { useState } from 'react';
import ForecastAssumptionsComponent from './forecast-assumptions';
import type { ForecastAssumptions as ForecastAssumptionsType } from '@/lib/types';
import { useToast } from '@/hooks/use-toast';
import { useDashboard } from '@/hooks/use-dashboard';

const getDefaultAssumptions = (): ForecastAssumptionsType => ({
    targetDate: undefined,
    premiumForecastLogic: 'continue_progress',
    dailyPlatformPremium: 0,
    premiumBreakdownLogic: 'ytd_share',
    // --- 核心修复：移除默认值，强制用户选择 ---
    earnedPremiumForecastLogic: undefined,
    userDefinedEarnedPremiumRatio: null,
    expenseForecastLogic: undefined,
    userDefinedExpenseRatio: null,
    lossForecastLogic: undefined,
    userDefinedLossRatio: null,
});


export default function ForecastSection() {
    const { processedData, setForecastAssumptions } = useDashboard();
    const { toast } = useToast();
    const [assumptions, setAssumptions] = useState<ForecastAssumptionsType>(getDefaultAssumptions());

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
            processedData={processedData}
        />
    );
}
