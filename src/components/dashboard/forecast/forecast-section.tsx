// src/components/dashboard/forecast/forecast-section.tsx
"use client";

import React, { useState, useEffect } from 'react';
import ForecastAssumptionsComponent from './forecast-assumptions';
import type { ForecastAssumptions as ForecastAssumptionsType } from '@/lib/types';
import { useToast } from '@/hooks/use-toast';
import { useDashboard } from '@/hooks/use-dashboard';
import { cloneDeep } from 'lodash';

const getDefaultAssumptions = (): ForecastAssumptionsType => ({
    targetDate: undefined,
    premiumForecastLogic: 'continue_progress',
    dailyPlatformPremium: 0,
    premiumBreakdownLogic: 'ytd_share',
    earnedPremiumForecastLogic: undefined,
    userDefinedEarnedByBiz: {},
    expenseForecastLogic: undefined,
    userDefinedExpenseByBiz: {},
    lossForecastLogic: undefined,
    userDefinedLossByBiz: {},
});


export default function ForecastSection() {
    const { processedData, setForecastAssumptions, forecastAssumptions: initialAssumptions } = useDashboard();
    const { toast } = useToast();
    
    const [assumptions, setAssumptions] = useState<ForecastAssumptionsType>(() => {
        return initialAssumptions ? cloneDeep(initialAssumptions) : getDefaultAssumptions();
    });

    // Save assumptions to localStorage whenever they change
    useEffect(() => {
        try {
            const assumptionsToSave = {
                ...assumptions,
                targetDate: assumptions.targetDate?.toISOString()
            };
            localStorage.setItem('forecastAssumptions', JSON.stringify(assumptionsToSave));
        } catch (e) {
            console.error("Failed to save forecast assumptions to localStorage", e);
        }
    }, [assumptions]);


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
