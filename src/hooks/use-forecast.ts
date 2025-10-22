// src/hooks/use-forecast.ts
"use client";

import { useState, useMemo } from 'react';
import { useDashboard } from './use-dashboard';
import type { ForecastAssumptions, ForecastResult, KpiValues, PremiumTarget, ProcessedBusinessData, RawBusinessData } from '@/lib/types';
import { calculateKpis, aggregateRawData, getEndDateFromPeriodId } from '@/lib/data';
import { differenceInDays, getDayOfYear } from 'date-fns';

function useForecast(assumptions: ForecastAssumptions): ForecastResult {
    const { processedData, premiumTargetState } = useDashboard();

    const forecastResult = useMemo<ForecastResult>(() => {
        if (!processedData || !processedData.summary || !assumptions.targetDate) {
            return null;
        }

        const baseSummary = processedData.summary;
        const baseDate = new Date(getEndDateFromPeriodId(baseSummary.periodId));
        const targetDate = assumptions.targetDate;
        
        if (targetDate <= baseDate) {
            return null; // Or return base data? For now, null.
        }

        // 1. Calculate forecast period
        const forecastDays = differenceInDays(targetDate, baseDate);
        const baseDayOfYear = getDayOfYear(baseDate);
        const targetDayOfYear = getDayOfYear(targetDate);
        const baseYear = baseDate.getFullYear();
        const isLeap = (baseYear % 4 === 0 && baseYear % 100 !== 0) || (baseYear % 400 === 0);
        const totalDaysInYear = isLeap ? 366 : 365;


        // 2. Determine total forecast premium
        let forecastTotalPremium = 0;
        const { premiumForecastLogic, dailyPlatformPremium, premiumBreakdownLogic } = assumptions;
        const { versions, activeVersionId, initialVersionId } = premiumTargetState;
        
        const activeTargets = versions.find(v => v.id === activeVersionId)?.targets || {};
        const initialTargets = versions.find(v => v.id === initialVersionId)?.targets || {};
        
        const baseTotalAdjustedTarget = activeTargets['车险整体'] || 0;
        const baseTotalInitialTarget = initialTargets['车险整体'] || 0;
        
        switch (premiumForecastLogic) {
            case 'continue_progress': {
                const dailyAchievementRate = baseSummary.kpis.premium_achievement_rate_ytd / baseDayOfYear;
                const targetAchievementRate = dailyAchievementRate * targetDayOfYear;
                forecastTotalPremium = (targetAchievementRate / 100) * baseTotalAdjustedTarget;
                break;
            }
            case 'daily_platform':
                forecastTotalPremium = baseSummary.kpis.premium_written + (dailyPlatformPremium * forecastDays);
                break;
            case 'achieve_initial':
                forecastTotalPremium = baseTotalInitialTarget;
                break;
            case 'achieve_adjusted':
                forecastTotalPremium = baseTotalAdjustedTarget;
                break;
        }

        // 3. Determine breakdown weights
        const totalNewPremium = forecastTotalPremium - baseSummary.kpis.premium_written;
        let breakdownWeights = new Map<string, number>();

        switch(premiumBreakdownLogic) {
            // ... Implement logic for all 4 breakdown options
            // For now, just use YTD share
            default: {
                const totalYtd = baseSummary.kpis.premium_written;
                baseSummary.byBusinessType.forEach(bt => {
                    breakdownWeights.set(bt.businessType, bt.kpis.premium_written / totalYtd);
                });
            }
        }

        // 4. Extrapolate all metrics
        const forecastByBusinessType: ProcessedBusinessData[] = baseSummary.byBusinessType.map(bt => {
            // LOCK-IN core ratios
            const baseKpis = bt.kpis;
            const baseExpenseRatio = baseKpis.expense_ratio;
            const baseLossRatio = baseKpis.loss_ratio;
            const baseAvgLossPerCase = baseKpis.avg_loss_per_case;
            const baseClaimFrequency = baseKpis.claim_frequency;
            const baseAvgPremiumPerPolicy = baseKpis.avg_premium_per_policy;

            // FORECAST new absolute values based on保费
            const newPremiumForBt = (breakdownWeights.get(bt.businessType) || 0) * totalNewPremium;
            const forecastPremiumWritten = baseKpis.premium_written + newPremiumForBt;
            const forecastPolicyCount = forecastPremiumWritten * 10000 / baseAvgPremiumPerPolicy;
            
            // New logic for earned premium (日均满期率)
            const dailyEarnedRate = (baseKpis.premium_earned / baseDayOfYear);
            const forecastPremiumEarned = dailyEarnedRate * targetDayOfYear;

            // Forecast expenses and losses based on locked-in rates
            const forecastExpenseAmountRaw = forecastPremiumWritten * (baseExpenseRatio / 100) * 10000;
            const forecastTotalLossAmount = forecastPremiumEarned * (baseLossRatio / 100);
            const forecastClaimCount = (forecastPolicyCount * (forecastPremiumEarned / forecastPremiumWritten)) * (baseClaimFrequency / 100);


            // Re-constitute a RawBusinessData-like object for recalculation
            const forecastRawData: RawBusinessData = {
                period_id: `FORECAST-${targetDate.toISOString()}`,
                period_label: `预演至 ${targetDate.toLocaleDateString()}`,
                business_type: bt.businessType,
                premium_written: forecastPremiumWritten,
                avg_premium_per_policy: baseAvgPremiumPerPolicy,
                premium_earned: forecastPremiumEarned,
                claim_count: forecastClaimCount,
                avg_loss_per_case: baseAvgLossPerCase,
                total_loss_amount: forecastTotalLossAmount,
                expense_ratio: baseExpenseRatio, // This is a locked rate, but calculateKpis expects it
                avg_commercial_index: baseKpis.avg_commercial_index,
                expense_amount_raw: forecastExpenseAmountRaw
            };

             const forecastKpis = calculateKpis(forecastRawData, forecastTotalPremium, activeTargets, initialTargets);

             return {
                 businessType: bt.businessType,
                 kpis: forecastKpis,
                 vcr: forecastKpis.variable_cost_ratio
             }
        });

        const forecastSummaryRaw = aggregateRawData(forecastByBusinessType.map(fbt => ({
            ...fbt.kpis,
            business_type: fbt.businessType,
            period_id: `FORECAST-${targetDate.toISOString()}`,
            period_label: `预演至 ${targetDate.toLocaleDateString()}`,
            // Pass the calculated raw values to the aggregation function
            premium_written: fbt.kpis.premium_written,
            premium_earned: fbt.kpis.premium_earned,
            total_loss_amount: fbt.kpis.total_loss_amount,
            claim_count: fbt.kpis.claim_count,
            expense_amount_raw: fbt.kpis.expense_amount * 10000,
            avg_premium_per_policy: fbt.kpis.avg_premium_per_policy,
            avg_commercial_index: fbt.kpis.avg_commercial_index,
            expense_ratio: fbt.kpis.expense_ratio,
        } as RawBusinessData)));

        const forecastSummaryKpis = calculateKpis(forecastSummaryRaw, forecastTotalPremium, activeTargets, initialTargets);
        
        return {
            byBusinessType: forecastByBusinessType,
            summary: {
                periodId: `FORECAST-${targetDate.toISOString()}`,
                kpis: forecastSummaryKpis,
                dynamicKpiId: baseSummary.dynamicKpiId,
                byBusinessType: forecastByBusinessType,
            },
            // Compare forecast to the original base data
            compareSummary: baseSummary, 
            popSummary: null,
        };

    }, [assumptions, processedData, premiumTargetState]);

    return forecastResult;
}

export default useForecast;
