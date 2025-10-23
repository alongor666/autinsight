// src/hooks/use-forecast.ts
"use client";

import { useMemo } from 'react';
import { useDashboard } from './use-dashboard';
import type { ForecastAssumptions, ForecastResult, KpiValues, ProcessedBusinessData, RawBusinessData, PeriodSummary } from '@/lib/types';
import { calculateKpis, aggregateRawData, getEndDateFromPeriodId, safeDivide, calculateTimeProgress } from '@/lib/data';
import { differenceInDays, getDayOfYear, parseISO } from 'date-fns';

function useForecast(assumptions: ForecastAssumptions | null): ForecastResult | null {
    const { processedData, premiumTargetState } = useDashboard();

    return useMemo<ForecastResult | null>(() => {
        const baseData = processedData?.summary;
        if (!baseData || !assumptions || !assumptions.targetDate) {
            return null;
        }

        const baseDateStr = getEndDateFromPeriodId(baseData.periodId);
        const baseDate = parseISO(baseDateStr);
        const targetDate = new Date(assumptions.targetDate);
        
        if (targetDate <= baseDate) return null;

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

        // 3. Determine breakdown weights for new premium
        const totalNewPremium = forecastTotalPremium - baseData.kpis.premium_written;
        let breakdownWeights = new Map<string, number>();

        switch (premiumBreakdownLogic) {
            case 'ytd_share': {
                const totalYtd = baseData.kpis.premium_written;
                baseData.byBusinessType.forEach(bt => { breakdownWeights.set(bt.businessType, safeDivide(bt.kpis.premium_written, totalYtd)); });
                break;
            }
            case 'pop_share': {
                if (processedData?.popSummary) {
                    const totalPop = processedData.popSummary.kpis.premium_written;
                    processedData.popSummary.byBusinessType.forEach(bt => { breakdownWeights.set(bt.businessType, safeDivide(bt.kpis.premium_written, totalPop)); });
                }
                break;
            }
            case 'adjusted_target_share': {
                const totalTarget = activeTargets['车险整体'] || 0;
                Object.entries(activeTargets).forEach(([bt, target]) => { if (bt !== '车险整体') breakdownWeights.set(bt, safeDivide(target, totalTarget)); });
                break;
            }
            case 'initial_target_share': {
                const totalTarget = initialTargets['车险整体'] || 0;
                Object.entries(initialTargets).forEach(([bt, target]) => { if (bt !== '车险整体') breakdownWeights.set(bt, safeDivide(target, totalTarget)); });
                break;
            }
        }
        if (breakdownWeights.size === 0 && baseData.kpis.premium_written > 0) { // Fallback
            const totalYtd = baseData.kpis.premium_written;
            baseData.byBusinessType.forEach(bt => { breakdownWeights.set(bt.businessType, safeDivide(bt.kpis.premium_written, totalYtd)); });
        }


        // 4. Extrapolate all metrics based on "locked-in" rates
        const forecastByBusinessType: ProcessedBusinessData[] = baseData.byBusinessType.map(bt => {
            const baseKpis = bt.kpis;
            
            // LOCK-IN core ratios and averages from the base data
            const lockedAvgPremiumPerPolicy = baseKpis.avg_premium_per_policy;
            const lockedClaimFrequency = baseKpis.claim_frequency;

            const newPremiumForBt = (breakdownWeights.get(bt.businessType) || 0) * totalNewPremium;
            const forecastPremiumWritten = baseKpis.premium_written + newPremiumForBt;

            // Determine final ratios based on user assumptions
            let finalEarnedPremiumRatio = 0;
            if (assumptions.earnedPremiumForecastLogic === 'user_defined' && assumptions.userDefinedEarnedByBiz && assumptions.userDefinedEarnedByBiz[bt.businessType] !== undefined) {
                finalEarnedPremiumRatio = assumptions.userDefinedEarnedByBiz[bt.businessType];
            } else { // 'current_rate'
                const dailyEarnedRate = safeDivide(baseKpis.premium_earned_ratio, baseDayOfYear);
                finalEarnedPremiumRatio = dailyEarnedRate * targetDayOfYear;
            }

            const finalExpenseRatio = (assumptions.expenseForecastLogic === 'user_defined' && assumptions.userDefinedExpenseByBiz && assumptions.userDefinedExpenseByBiz[bt.businessType] !== undefined)
                ? assumptions.userDefinedExpenseByBiz[bt.businessType]
                : baseKpis.expense_ratio;
            
            const finalLossRatio = (assumptions.lossForecastLogic === 'user_defined' && assumptions.userDefinedLossByBiz && assumptions.userDefinedLossByBiz[bt.businessType] !== undefined)
                ? assumptions.userDefinedLossByBiz[bt.businessType]
                : baseKpis.loss_ratio;

            // FORECAST new absolute values
            const forecastPremiumEarned = forecastPremiumWritten * (finalEarnedPremiumRatio / 100);
            
            const forecastExpenseAmountRaw = forecastPremiumWritten * (finalExpenseRatio / 100);

            const forecastTotalLossAmount = forecastPremiumEarned * (finalLossRatio / 100);
            const forecastPolicyCount = safeDivide(forecastPremiumWritten * 10000, lockedAvgPremiumPerPolicy);
            const forecastClaimCount = safeDivide(forecastPolicyCount * safeDivide(forecastPremiumEarned, forecastPremiumWritten) * lockedClaimFrequency, 100);

            // Re-constitute a RawBusinessData-like object for recalculation
            const forecastRawData: RawBusinessData = {
                period_id: `FORECAST-${targetDate.toISOString().split('T')[0]}`,
                period_label: `预演至 ${targetDate.toLocaleDateString()}`,
                business_type: bt.businessType,
                premium_written: forecastPremiumWritten,
                avg_premium_per_policy: lockedAvgPremiumPerPolicy,
                premium_earned: forecastPremiumEarned,
                claim_count: forecastClaimCount,
                total_loss_amount: forecastTotalLossAmount,
                expense_ratio: 0, // Placeholder
                avg_commercial_index: baseKpis.avg_commercial_index,
                expense_amount_raw: forecastExpenseAmountRaw, 
            };

            const forecastKpis = calculateKpis(forecastRawData, forecastTotalPremium, activeTargets, initialTargets);
            
            // --- CORE FIX for `premium_time_progress_achievement_rate` ---
            const forecastPeriodPremium = forecastPremiumWritten - baseKpis.premium_written;
            const forecastPeriodDays = differenceInDays(targetDate, baseDate);
            const totalYearDays = (new Date(targetDate.getFullYear(), 11, 31).getTime() - new Date(targetDate.getFullYear(), 0, 1).getTime()) / (1000 * 60 * 60 * 24) + 1;
            const forecastPeriodTarget = safeDivide(baseTotalAdjustedTarget, totalYearDays) * forecastPeriodDays;
            forecastKpis.premium_time_progress_achievement_rate = safeDivide(forecastPeriodPremium, forecastPeriodTarget) * 100;
            // --- End Fix ---


            return { businessType: bt.businessType, kpis: forecastKpis, vcr: forecastKpis.variable_cost_ratio };
        });

        const forecastSummaryRawData: RawBusinessData[] = forecastByBusinessType.map(fbt => {
            const raw: Partial<RawBusinessData> = {
                ...fbt.kpis,
                business_type: fbt.businessType,
                period_id: `FORECAST-${targetDate.toISOString().split('T')[0]}`,
                period_label: `预演至 ${targetDate.toLocaleDateString()}`,
            };
            return raw as RawBusinessData;
        });

        const aggregatedForecastRaw = aggregateRawData(forecastSummaryRawData);
        const forecastSummaryKpis = calculateKpis(aggregatedForecastRaw, forecastTotalPremium, activeTargets, initialTargets);
        
        // --- CORE FIX for `premium_time_progress_achievement_rate` for SUMMARY ---
        const forecastPeriodPremiumTotal = forecastSummaryKpis.premium_written - baseData.kpis.premium_written;
        const forecastPeriodDaysTotal = differenceInDays(targetDate, baseDate);
        const totalYearDaysTotal = (new Date(targetDate.getFullYear(), 11, 31).getTime() - new Date(targetDate.getFullYear(), 0, 1).getTime()) / (1000 * 60 * 60 * 24) + 1;
        const forecastPeriodTargetTotal = safeDivide(baseTotalAdjustedTarget, totalYearDaysTotal) * forecastPeriodDaysTotal;
        forecastSummaryKpis.premium_time_progress_achievement_rate = safeDivide(forecastPeriodPremiumTotal, forecastPeriodTargetTotal) * 100;
        // --- End Fix ---

        const forecastSummary: PeriodSummary = {
            periodId: `FORECAST-${targetDate.toISOString().split('T')[0]}`,
            kpis: forecastSummaryKpis,
            dynamicKpiId: baseData.dynamicKpiId,
            byBusinessType: forecastByBusinessType,
        };

        return { summary: forecastSummary, byBusinessType: forecastByBusinessType };

    }, [assumptions, processedData, premiumTargetState]);
}

export default useForecast;
