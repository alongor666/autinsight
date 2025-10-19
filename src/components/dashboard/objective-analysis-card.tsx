// src/components/dashboard/objective-analysis-card.tsx
"use client";

import React, { useMemo } from 'react';
import { useDashboard } from '@/hooks/use-dashboard';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { TrendingDown } from 'lucide-react';
import { getPremiumProgressStatus, getDynamicColorByPremiumProgress } from '@/lib/colors';
import { KPIS } from '@/lib/kpi-config';
import { formatKpiValue, safeDivide, getComparisonMetrics } from '@/lib/data';
import type { KpiKey, PremiumProgressStatus } from '@/lib/types';
import { cn } from '@/lib/utils';
import { DualProgress } from '../ui/dual-progress';
import ChartTableView from './charts/chart-table-view';

type BaseTargetType = 'premium' | 'policy_count' | 'avg_premium';

interface ObjectiveAnalysisCardProps {
    title: string;
    objectiveKpi: KpiKey;
    objectiveUnit: string;
    baseTargetType: BaseTargetType;
    latestAvgPremium?: number;
    latestPolicyCount?: number;
}

const premiumProgressStatusConfig: Record<PremiumProgressStatus, { label: string }> = {
    high_danger: { label: '高危' },
    danger: { label: '危险' },
    warning: { label: '预警' },
    healthy: { label: '健康' },
    excellent: { label: '卓越' },
    neutral: { label: '无数据' },
};


export default function ObjectiveAnalysisCard({ 
    title, 
    objectiveKpi,
    objectiveUnit,
    baseTargetType,
    latestAvgPremium,
    latestPolicyCount
}: ObjectiveAnalysisCardProps) {
    const { processedData, analysisMode, premiumTargets } = useDashboard();

    const analysisData = useMemo(() => {
        const isPopMode = analysisMode === 'pop';
        const currentData = (isPopMode ? processedData?.popSummary : processedData?.summary);
        if (!currentData) return [];

        return currentData.byBusinessType.map(d => {
            const annualPremiumTarget = premiumTargets[d.businessType] || 0;
            let target = 0;

            // Calculate dynamic target based on type
            if (baseTargetType === 'premium') {
                target = isPopMode ? safeDivide(annualPremiumTarget, 52.14) : annualPremiumTarget;
            } else if (baseTargetType === 'policy_count' && latestAvgPremium) {
                const annualPolicyTarget = safeDivide(annualPremiumTarget, latestAvgPremium);
                target = isPopMode ? safeDivide(annualPolicyTarget, 52.14) : annualPolicyTarget;
            } else if (baseTargetType === 'avg_premium' && latestPolicyCount) {
                const annualPolicyTarget = safeDivide(annualPremiumTarget, latestPolicyCount > 0 ? latestPolicyCount : 1);
                target = isPopMode ? safeDivide(annualPolicyTarget, 52.14) : annualPolicyTarget;
                 if(baseTargetType === 'avg_premium') {
                    target = safeDivide(annualPremiumTarget * 10000, latestPolicyCount);
                 }
            }
            
            const achieved = d.kpis[objectiveKpi];
            const achievementRate = safeDivide(achieved, target) * 100;
            
            // For status and color, we still use the time-adjusted premium progress rate as the benchmark
            const timeProgressRate = d.kpis.premium_time_progress_achievement_rate; 

            return {
                businessType: d.businessType,
                target,
                achieved,
                achievementRate,
                status: getPremiumProgressStatus(timeProgressRate),
                gap: target - achieved,
                kpis: d.kpis,
                vcr: d.vcr,
            }
        }).sort((a, b) => b.achievementRate - a.achievementRate);

    }, [processedData, analysisMode, premiumTargets, objectiveKpi, baseTargetType, latestAvgPremium, latestPolicyCount]);

    const targetKpiId = `${objectiveKpi}_target` as KpiKey;
    const achievementRateKpiId = `${objectiveKpi}_achievement_rate` as KpiKey;
    const gapKpiId = `${objectiveKpi}_gap` as KpiKey;

    KPIS[targetKpiId] = { id: targetKpiId, name: `目标${KPIS[objectiveKpi].name}`, unit: objectiveUnit, type: KPIS[objectiveKpi].type, positiveChangeIs: 'increase', description: '' };
    KPIS[achievementRateKpiId] = { id: achievementRateKpiId, name: '达成率', unit: '%', type: 'ratio', positiveChangeIs: 'increase', description: '' };
    KPIS[gapKpiId] = { id: gapKpiId, name: '缺口', unit: objectiveUnit, type: KPIS[objectiveKpi].type, positiveChangeIs: 'decrease', description: '' };
    
    const tableData = useMemo(() => analysisData.map(item => ({
        businessType: item.businessType,
        kpis: { 
            [targetKpiId]: item.target,
            [objectiveKpi]: item.achieved,
            [gapKpiId]: item.gap,
            [achievementRateKpiId]: item.achievementRate,
        },
        vcr: item.vcr,
    })), [analysisData, targetKpiId, objectiveKpi, gapKpiId, achievementRateKpiId]);


    return (
        <Card>
            <CardHeader>
                <CardTitle>{title}</CardTitle>
                <CardDescription>对比{analysisMode === 'pop' ? '周度' : '累计'}达成与目标</CardDescription>
            </CardHeader>
            <CardContent>
                <Tabs defaultValue="chart" className="w-full">
                    <div className="flex justify-end mb-2">
                        <TabsList>
                            <TabsTrigger value="chart">图形视图</TabsTrigger>
                            <TabsTrigger value="table">表格视图</TabsTrigger>
                        </TabsList>
                    </div>
                    <TabsContent value="chart">
                         <div className="space-y-4 max-h-[500px] overflow-y-auto pr-4">
                            {analysisData.map(item => {
                                if (item.target <= 0) return null;
                                const config = premiumProgressStatusConfig[item.status];
                                const indicatorColor = getDynamicColorByPremiumProgress(item.achievementRate);
                                return (
                                    <TooltipProvider key={item.businessType}>
                                        <Tooltip>
                                            <TooltipTrigger asChild>
                                                <div className="grid grid-cols-[1fr,100px] items-center gap-4 text-sm">
                                                    <div className="flex flex-col gap-1">
                                                        <div className="truncate font-medium flex items-center justify-between">
                                                            <span>{item.businessType}</span>
                                                            <span className="text-xs text-muted-foreground font-mono">
                                                                {formatKpiValue(item.achieved, objectiveKpi, true)} / {formatKpiValue(item.target, objectiveKpi, true)}
                                                            </span>
                                                        </div>
                                                        <DualProgress value={item.achievementRate} target={100} barColor={indicatorColor} />
                                                    </div>
                                                    <div className="flex items-center justify-end gap-2 font-semibold">
                                                        <span style={{ color: indicatorColor }}>
                                                            {item.achievementRate.toFixed(1)}%
                                                        </span>
                                                    </div>
                                                </div>
                                            </TooltipTrigger>
                                            <TooltipContent>
                                                <p className="font-bold">{item.businessType}</p>
                                                <p>达成率: {item.achievementRate.toFixed(1)}%</p>
                                                <p>状态: {config.label}</p>
                                                <hr className="my-1" />
                                                <p>已达成: {formatKpiValue(item.achieved, objectiveKpi)}</p>
                                                <p>目标: {formatKpiValue(item.target, objectiveKpi)}</p>
                                            </TooltipContent>
                                        </Tooltip>
                                    </TooltipProvider>
                                );
                            })}
                        </div>
                    </TabsContent>
                    <TabsContent value="table">
                        <ChartTableView
                            data={tableData}
                            columns={[
                                'businessType' as KpiKey, 
                                targetKpiId,
                                objectiveKpi,
                                gapKpiId,
                                achievementRateKpiId
                            ]}
                            defaultSortKey={achievementRateKpiId}
                            customCellRender={{
                                [gapKpiId]: (value: number) => (
                                    <span className={value > 0 ? 'text-red-500' : 'text-emerald-500'}>
                                        {formatKpiValue(value, objectiveKpi)}
                                    </span>
                                ),
                                [targetKpiId]: (value: number) => formatKpiValue(value, objectiveKpi),
                                [objectiveKpi]: (value: number) => formatKpiValue(value, objectiveKpi),
                                [achievementRateKpiId]: (value: number) => (
                                    <span style={{ color: getDynamicColorByPremiumProgress(value) }}>
                                        {formatKpiValue(value, achievementRateKpiId)}
                                    </span>
                                )
                            }}
                        />
                    </TabsContent>
                </Tabs>
            </CardContent>
        </Card>
    );
}