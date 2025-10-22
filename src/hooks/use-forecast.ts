// src/hooks/use-forecast.ts
"use client";

import { useMemo } from 'react';
import { useDashboard } from './use-dashboard';
import type { ForecastAssumptions, ForecastResult, KpiValues, PremiumTarget, ProcessedBusinessData, RawBusinessData, PeriodSummary } from '@/lib/types';
import { calculateKpis, aggregateRawData, getEndDateFromPeriodId, safeDivide } from '@/lib/data';
import { differenceInDays, getDayOfYear } from 'date-fns';

function useForecast(assumptions: ForecastAssumptions): ForecastResult {
    const { processedData, premiumTargetState } = useDashboard();

    const forecastResult = useMemo<ForecastResult>(() => {
        const baseData = processedData?.summary;
        if (!baseData || !assumptions.targetDate) {
            return null;
        }
        
        const baseDate = new Date(getEndDateFromPeriodId(baseData.periodId));
        const targetDate = assumptions.targetDate;

        if (targetDate <= baseDate) {
            return null; // Can't forecast to the past or present
        }

        // 1. Calculate forecast period
        const forecastDays = differenceInDays(targetDate, baseDate);
        const baseDayOfYear = getDayOfYear(baseDate);
        const targetDayOfYear = getDayOfYear(targetDate);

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
                const dailyAchievementRate = safeDivide(baseData.kpis.premium_achievement_rate_ytd, baseDayOfYear);
                const targetAchievementRate = dailyAchievementRate * targetDayOfYear;
                forecastTotalPremium = safeDivide(targetAchievementRate, 100) * baseTotalAdjustedTarget;
                break;
            }
            case 'daily_platform':
                forecastTotalPremium = baseData.kpis.premium_written + (dailyPlatformPremium * forecastDays);
                break;
            case 'achieve_initial':
                forecastTotalPremium = baseTotalInitialTarget;
                break;
            case 'achieve_adjusted':
                forecastTotalPremium = baseTotalAdjustedTarget;
                break;
        }

        // 3. Determine breakdown weights
        const totalNewPremium = forecastTotalPremium - baseData.kpis.premium_written;
        let breakdownWeights = new Map<string, number>();

        switch (premiumBreakdownLogic) {
            case 'ytd_share': {
                const totalYtd = baseData.kpis.premium_written;
                baseData.byBusinessType.forEach(bt => {
                    breakdownWeights.set(bt.businessType, safeDivide(bt.kpis.premium_written, totalYtd));
                });
                break;
            }
            case 'pop_share': {
                if (processedData?.popSummary) {
                    const totalPop = processedData.popSummary.kpis.premium_written;
                    processedData.popSummary.byBusinessType.forEach(bt => {
                        breakdownWeights.set(bt.businessType, safeDivide(bt.kpis.premium_written, totalPop));
                    });
                }
                break; // Fallback to YTD if no PoP
            }
            case 'adjusted_target_share': {
                const totalTarget = activeTargets['车险整体'] || 0;
                Object.entries(activeTargets).forEach(([bt, target]) => {
                    if (bt !== '车险整体') {
                        breakdownWeights.set(bt, safeDivide(target, totalTarget));
                    }
                });
                break;
            }
            case 'initial_target_share': {
                const totalTarget = initialTargets['车险整体'] || 0;
                Object.entries(initialTargets).forEach(([bt, target]) => {
                    if (bt !== '车险整体') {
                        breakdownWeights.set(bt, safeDivide(target, totalTarget));
                    }
                });
                break;
            }
        }
        if (breakdownWeights.size === 0) { // Fallback for pop_share if no pop data
            const totalYtd = baseData.kpis.premium_written;
            baseData.byBusinessType.forEach(bt => {
                breakdownWeights.set(bt.businessType, safeDivide(bt.kpis.premium_written, totalYtd));
            });
        }


        // 4. Extrapolate all metrics based on "locked-in" rates
        const forecastByBusinessType: ProcessedBusinessData[] = baseData.byBusinessType.map(bt => {
            // LOCK-IN core ratios and averages from the base data
            const baseKpis = bt.kpis;
            const lockedAvgPremiumPerPolicy = baseKpis.avg_premium_per_policy;
            const lockedExpenseRatio = baseKpis.expense_ratio;
            const lockedLossRatio = baseKpis.loss_ratio;
            const lockedClaimFrequency = baseKpis.claim_frequency;
            const dailyEarnedRate = safeDivide(baseKpis.premium_earned, baseDayOfYear);

            // FORECAST new absolute values
            const newPremiumForBt = (breakdownWeights.get(bt.businessType) || 0) * totalNewPremium;
            const forecastPremiumWritten = baseKpis.premium_written + newPremiumForBt;
            
            const forecastPremiumEarned = dailyEarnedRate * targetDayOfYear;
            const forecastPolicyCount = safeDivide(forecastPremiumWritten * 10000, lockedAvgPremiumPerPolicy);
            const forecastExpenseAmount = forecastPremiumWritten * (lockedExpenseRatio / 100);
            const forecastTotalLossAmount = forecastPremiumEarned * (lockedLossRatio / 100);
            const forecastClaimCount = safeDivide(forecastPolicyCount * safeDivide(forecastPremiumEarned, forecastPremiumWritten) * lockedClaimFrequency, 100);

            // Re-constitute a RawBusinessData-like object for recalculation
            const forecastRawData: RawBusinessData = {
                period_id: `FORECAST-${targetDate.toISOString().split('T')[0]}`,
                period_label: `预演至 ${targetDate.toLocaleDateString()}`,
                business_type: bt.businessType,
                premium_written: forecastPremiumWritten,
                avg_premium_per_policy: lockedAvgPremiumPerPolicy, // Locked
                premium_earned: forecastPremiumEarned,
                claim_count: forecastClaimCount,
                total_loss_amount: forecastTotalLossAmount,
                expense_ratio: lockedExpenseRatio, // Locked
                avg_commercial_index: baseKpis.avg_commercial_index, // Locked
                expense_amount_raw: forecastExpenseAmount * 10000,
            };

            const forecastKpis = calculateKpis(forecastRawData, forecastTotalPremium, activeTargets, initialTargets);

            return {
                businessType: bt.businessType,
                kpis: forecastKpis,
                vcr: forecastKpis.variable_cost_ratio
            };
        });

        const forecastSummaryRawData: RawBusinessData[] = forecastByBusinessType.map(fbt => ({
            ...fbt.kpis,
            business_type: fbt.businessType,
            period_id: `FORECAST-${targetDate.toISOString().split('T')[0]}`,
            period_label: `预演至 ${targetDate.toLocaleDateString()}`,
            expense_amount_raw: fbt.kpis.expense_amount * 10000,
        } as RawBusinessData));

        const aggregatedForecastRaw = aggregateRawData(forecastSummaryRawData);
        
        const forecastSummaryKpis = calculateKpis(aggregatedForecastRaw, forecastTotalPremium, activeTargets, initialTargets);
        
        const forecastSummary: PeriodSummary = {
            periodId: `FORECAST-${targetDate.toISOString().split('T')[0]}`,
            kpis: forecastSummaryKpis,
            dynamicKpiId: baseData.dynamicKpiId,
            byBusinessType: forecastByBusinessType,
        };

        return {
            byBusinessType: forecastByBusinessType,
            summary: forecastSummary,
            compareSummary: baseData, 
            popSummary: null,
        };

    }, [assumptions, processedData, premiumTargetState]);

    return forecastResult;
}

export default useForecast;
