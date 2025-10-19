// src/components/dashboard/thematic-analysis.tsx
"use client";

import React, { useMemo } from 'react';
import { useDashboard } from '@/hooks/use-dashboard';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { AlertTriangle, CheckCircle, Info, ShieldAlert, TrendingDown, ArrowUp, ArrowDown, Minus } from 'lucide-react';
import { getLossRatioStatus, getDynamicColorByLossRatio, getPremiumProgressStatus, getDynamicColorByPremiumProgress } from '@/lib/colors';
import { KPIS } from '@/lib/kpi-config';
import { formatKpiValue, getComparisonMetrics } from '@/lib/data';
import type { LossRatioStatus, KpiKey } from '@/lib/types';
import ChartTableView from './charts/chart-table-view';
import { DualProgress } from '../ui/dual-progress';
import { cn } from '@/lib/utils';

const lossRatioStatusConfig: Record<LossRatioStatus, { label: string, icon: React.ReactNode }> = {
    high_danger: { label: '高危', icon: <ShieldAlert className="h-4 w-4 text-purple-600" /> },
    danger: { label: '危险', icon: <AlertTriangle className="h-4 w-4 text-red-600" /> },
    warning: { label: '预警', icon: <AlertTriangle className="h-4 w-4 text-orange-500" /> },
    healthy: { label: '健康', icon: <CheckCircle className="h-4 w-4 text-blue-600" /> },
    excellent: { label: '卓越', icon: <CheckCircle className="h-4 w-4 text-green-600" /> },
    neutral: { label: '无数据', icon: <Info className="h-4 w-4 text-gray-500" /> },
};


const TimeProgressAnalysisCard = ({
    title,
    description,
    objectiveKpi,
    achievedKpi,
    targetKpi,
    achievementRateKpi,
    gapKpi,
    extraFactorKpi
}: {
    title: string,
    description: string,
    objectiveKpi: KpiKey,
    achievedKpi: KpiKey,
    targetKpi: KpiKey,
    achievementRateKpi: KpiKey,
    gapKpi?: KpiKey,
    extraFactorKpi?: KpiKey
}) => {
    const { processedData, analysisMode } = useDashboard();

    const data = useMemo(() => {
        const currentData = (analysisMode === 'pop' ? processedData?.popSummary : processedData?.summary);
        if (!currentData) return [];

        return currentData.byBusinessType.map(d => {
            return {
                businessType: d.businessType,
                kpis: d.kpis,
                vcr: d.vcr,
            };
        }).sort((a,b) => (b.kpis[objectiveKpi] || 0) - (a.kpis[objectiveKpi] || 0));

    }, [processedData, analysisMode, objectiveKpi]);

    const tableColumns: KpiKey[] = [
        'businessType' as KpiKey,
        targetKpi,
        achievedKpi,
    ];
    if (gapKpi) {
        tableColumns.push(gapKpi);
    }
    tableColumns.push(achievementRateKpi, 'time_progress', objectiveKpi);

    if (extraFactorKpi) {
        tableColumns.splice(2, 0, extraFactorKpi);
    }
    if(objectiveKpi === "policy_count_time_progress_achievement_rate") {
        tableColumns.splice(3, 0, 'latest_week_policy_count' as KpiKey);
    }


    return (
        <Card>
            <CardHeader>
                <CardTitle>{title}</CardTitle>
                <CardDescription>{description}</CardDescription>
            </CardHeader>
            <CardContent>
                <Tabs defaultValue="chart">
                     <div className="flex justify-end mb-4">
                        <TabsList>
                            <TabsTrigger value="chart">图形视图</TabsTrigger>
                            <TabsTrigger value="table">表格视图</TabsTrigger>
                        </TabsList>
                    </div>
                    <TabsContent value="chart">
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                            {data.map(item => {
                                const timeProgressRate = item.kpis[objectiveKpi];
                                const status = getPremiumProgressStatus(timeProgressRate);
                                const indicatorColor = getDynamicColorByPremiumProgress(timeProgressRate);
                                const achievedValue = item.kpis[achievedKpi];

                                let targetValue = item.kpis[targetKpi];
                                if (analysisMode === 'pop') {
                                    targetValue = item.kpis[objectiveKpi] > 0 ? (item.kpis[achievedKpi] / (item.kpis[objectiveKpi]/100)) / (item.kpis['time_progress']/100) : 0;
                                    if(achievedKpi === 'policy_count') {
                                        targetValue = item.kpis[objectiveKpi] > 0 ? (item.kpis[achievedKpi] / (item.kpis[objectiveKpi]/100)) / (item.kpis['time_progress']/100) : 0;
                                    }
                                }

                                return (
                                    <Card key={item.businessType} className="flex flex-col justify-between">
                                        <CardHeader className="pb-2">
                                            <CardTitle className="text-base truncate" title={item.businessType}>
                                                {item.businessType}
                                            </CardTitle>
                                        </CardHeader>
                                        <CardContent>
                                            <div className="text-3xl font-bold mb-2" style={{ color: indicatorColor }}>
                                                {formatKpiValue(timeProgressRate, objectiveKpi)}
                                            </div>
                                            <p className="text-xs text-muted-foreground">
                                                {formatKpiValue(achievedValue, achievedKpi)} / {formatKpiValue(targetValue, targetKpi)}
                                            </p>
                                            <DualProgress
                                              value={item.kpis[achievementRateKpi]}
                                              target={item.kpis.time_progress}
                                              barColor={indicatorColor}
                                              className="mt-2"
                                            />
                                        </CardContent>
                                    </Card>
                                )
                            })}
                        </div>
                    </TabsContent>
                    <TabsContent value="table">
                        <ChartTableView
                            data={data}
                            columns={tableColumns}
                            defaultSortKey={objectiveKpi}
                            customCellRender={{
                                [objectiveKpi]: (value: number) => (
                                    <span style={{ color: getDynamicColorByPremiumProgress(value) }} className="font-bold">
                                        {formatKpiValue(value, objectiveKpi)}
                                    </span>
                                ),
                                ...(gapKpi && {
                                    [gapKpi]: (value: number) => (
                                        <span className={cn(value > 0 ? "text-red-500" : "text-green-500")}>
                                            {formatKpiValue(value, gapKpi!)}
                                        </span>
                                    )
                                })
                            }}
                        />
                    </TabsContent>
                </Tabs>
            </CardContent>
        </Card>
    )
}

const TrendAnalysisCard = ({ title, description, kpiId }: { title: string, description: string, kpiId: KpiKey }) => {
    const { processedData, analysisMode } = useDashboard();
    
    const data = useMemo(() => {
        const currentData = (analysisMode === 'pop' ? processedData?.popSummary : processedData?.summary)?.byBusinessType;
        const previousData = processedData?.compareSummary?.byBusinessType;
        if (!currentData || !previousData) return [];

        const previousMap = new Map(previousData.map(d => [d.businessType, d.kpis[kpiId]]));
        
        return currentData.map(d => {
            const currentValue = d.kpis[kpiId];
            const previousValue = previousMap.get(d.businessType);
            const comparison = getComparisonMetrics(currentValue, previousValue!, kpiId);
            return {
                businessType: d.businessType,
                currentValue,
                previousValue,
                comparison
            };
        }).sort((a,b) => b.currentValue - a.currentValue);

    }, [processedData, analysisMode, kpiId]);

    const TrendIcon = ({ isBetter }: { isBetter: boolean | null }) => {
        if (isBetter === null) return <Minus className="h-4 w-4 text-muted-foreground" />;
        const kpi = KPIS[kpiId];
        const isIncrease = kpi.positiveChangeIs === 'increase';
        let Icon, color;

        if (isBetter) {
            Icon = isIncrease ? ArrowUp : ArrowDown;
            color = "text-emerald-500";
        } else {
            Icon = isIncrease ? ArrowDown : ArrowUp;
            color = "text-red-500";
        }
        
        return <Icon className={cn("h-4 w-4", color)} />;
    };

    return (
        <Card>
            <CardHeader>
                <CardTitle>{title}</CardTitle>
                <CardDescription>{description}</CardDescription>
            </CardHeader>
            <CardContent>
                 <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                    {data.map(item => (
                        <Card key={item.businessType} className="flex flex-col justify-between">
                            <CardHeader className="pb-2">
                                <CardTitle className="text-base truncate" title={item.businessType}>
                                    {item.businessType}
                                </CardTitle>
                            </CardHeader>
                            <CardContent>
                                <div className="text-3xl font-bold mb-2">
                                    {formatKpiValue(item.currentValue, kpiId)}
                                </div>
                                <div className={cn("flex items-center gap-1 text-sm font-semibold", item.comparison.isBetter ? 'text-emerald-500' : 'text-red-500')}>
                                    <TrendIcon isBetter={item.comparison.isBetter} />
                                    {item.comparison.change}
                                    <span className="font-normal text-muted-foreground">{item.comparison.changePerc}</span>
                                </div>
                                <p className="text-xs text-muted-foreground mt-2">
                                    上期: {formatKpiValue(item.previousValue, kpiId)}
                                </p>
                            </CardContent>
                        </Card>
                    ))}
                 </div>
            </CardContent>
        </Card>
    );
};

const PremiumAnalysisTab = () => {
    return (
        <div className="space-y-6">
            <TimeProgressAnalysisCard
                title="保费进度分析"
                description="衡量各业务线保费收入相对于时间流逝的快慢"
                objectiveKpi="premium_time_progress_achievement_rate"
                achievedKpi="premium_written"
                targetKpi="annual_premium_target"
                achievementRateKpi="premium_achievement_rate_ytd"
                gapKpi="premium_gap"
            />
            <TimeProgressAnalysisCard
                title="保单件数进度分析"
                description="衡量保单件数增长速度与时间流逝速度的对比"
                objectiveKpi="policy_count_time_progress_achievement_rate"
                achievedKpi="policy_count"
                targetKpi="annual_policy_count_target"
                achievementRateKpi="policy_count_achievement_rate_ytd"
                extraFactorKpi='latest_week_avg_premium'
            />
            <TrendAnalysisCard 
              title="单均保费分析"
              description="对比各业务线单均保费的环比变化"
              kpiId="avg_premium_per_policy"
            />
        </div>
    )
}

const LossAnalysisTab = () => {
    const { processedData, analysisMode } = useDashboard();

    const lossRatioData: LossRatioByBiz[] = useMemo(() => {
        const currentData = (analysisMode === 'pop' ? processedData?.popSummary : processedData?.summary)?.byBusinessType;
        const previousData = processedData?.compareSummary?.byBusinessType;

        if (!currentData) return [];
        const previousMap = new Map(previousData?.map(d => [d.businessType, d.kpis.loss_ratio]));
        
        return currentData.map(d => {
            const lossRatio = d.kpis.loss_ratio;
            const prevLossRatio = previousMap.get(d.businessType);
            const isWorsened = prevLossRatio !== undefined ? lossRatio > prevLossRatio : null;
            return {
                businessType: d.businessType,
                lossRatio,
                status: getLossRatioStatus(lossRatio),
                isWorsened,
            }
        }).sort((a, b) => b.lossRatio - a.lossRatio);

    }, [processedData, analysisMode]);

    return (
        <div className="space-y-6">
            <Card>
                <CardHeader>
                    <CardTitle>满期赔付率概览</CardTitle>
                    <CardDescription>按业务类型展示赔付风险等级，并高亮环比恶化的业务</CardDescription>
                </CardHeader>
                <CardContent>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                        {lossRatioData.map(item => {
                            const config = lossRatioStatusConfig[item.status];
                            const indicatorColor = getDynamicColorByLossRatio(item.lossRatio);
                            return (
                                <Card key={item.businessType}>
                                <CardContent className="pt-6">
                                    <div className="flex justify-between items-start">
                                        <p className="text-base font-semibold truncate pr-2" title={item.businessType}>{item.businessType}</p>
                                        {item.isWorsened && (
                                            <TooltipProvider>
                                                <Tooltip>
                                                <TooltipTrigger>
                                                    <TrendingDown className="h-5 w-5 text-red-500" />
                                                </TooltipTrigger>
                                                <TooltipContent>
                                                    <p>赔付率环比恶化</p>
                                                </TooltipContent>
                                                </Tooltip>
                                            </TooltipProvider>
                                        )}
                                    </div>
                                    <div
                                        className="text-3xl font-bold my-2"
                                        style={{ color: indicatorColor }}
                                    >
                                        {item.lossRatio.toFixed(1)}%
                                    </div>
                                    <div
                                        className="relative h-2 w-full overflow-hidden rounded-full bg-secondary"
                                        title={`赔付率: ${item.lossRatio.toFixed(1)}%`}
                                    >
                                        <div
                                            className="h-full"
                                            style={{ width: `${Math.min(item.lossRatio, 100)}%`, backgroundColor: indicatorColor }}
                                        />
                                    </div>
                                    <div className="flex items-center justify-center gap-2 text-sm mt-2 font-medium" style={{ color: indicatorColor }}>
                                        {config.icon}
                                        <span>{config.label}</span>
                                    </div>
                                </CardContent>
                                </Card>
                            );
                        })}
                    </div>
                </CardContent>
            </Card>
            <TrendAnalysisCard 
              title="已报告赔款分析"
              description="对比各业务线已报告赔款的环比变化"
              kpiId="total_loss_amount"
            />
            <TrendAnalysisCard 
              title="案均赔款分析"
              description="对比各业务线案均赔款的环比变化"
              kpiId="avg_loss_per_case"
            />
             <TrendAnalysisCard 
              title="赔案件数分析"
              description="对比各业务线已报案件数的环比变化"
              kpiId="claim_count"
            />
        </div>
    )
}


export default function ThematicAnalysis() {
    const { status } = useDashboard();
    if (status !== 'ready') return null;

    return (
        <div>
            <h2 className="text-xl font-bold tracking-tight mb-4">专题分析</h2>
            <Tabs defaultValue="premium">
                <TabsList className="grid w-full grid-cols-5 mb-4">
                    <TabsTrigger value="overview" disabled>概况</TabsTrigger>
                    <TabsTrigger value="premium">保费分析</TabsTrigger>
                    <TabsTrigger value="loss">赔付分析</TabsTrigger>
                    <TabsTrigger value="expense" disabled>费用分析</TabsTrigger>
                    <TabsTrigger value="contribution" disabled>边贡分析</TabsTrigger>
                </TabsList>
                <TabsContent value="premium">
                    <PremiumAnalysisTab />
                </TabsContent>
                <TabsContent value="loss">
                    <LossAnalysisTab />
                </TabsContent>
            </Tabs>
        </div>
    );
}

interface LossRatioByBiz {
  businessType: string;
  lossRatio: number;
  status: LossRatioStatus;
  isWorsened: boolean | null;
}
