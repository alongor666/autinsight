// src/components/dashboard/thematic-analysis.tsx
"use client";

import React, { useMemo } from 'react';
import { useDashboard } from '@/hooks/use-dashboard';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { AlertTriangle, CheckCircle, Info, ShieldAlert, TrendingDown, ArrowUp, ArrowDown, Minus } from 'lucide-react';
import { getLossRatioStatus, getDynamicColorByLossRatio, getPremiumProgressStatus, getDynamicColorByPremiumProgress, getDynamicColorByVCR } from '@/lib/colors';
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
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 xl:grid-cols-4 gap-4">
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
                                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                                            <CardTitle className="text-sm font-medium text-current/70" title={item.businessType}>
                                                {item.businessType}
                                            </CardTitle>
                                        </CardHeader>
                                        <CardContent>
                                            <div className="text-2xl font-bold" style={{ color: indicatorColor }}>
                                                {formatKpiValue(timeProgressRate, objectiveKpi)}
                                            </div>
                                            <p className="text-xs text-muted-foreground mt-1">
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
        }).sort((a,b) => Math.abs(b.comparison.diff) - Math.abs(a.comparison.diff));

    }, [processedData, analysisMode, kpiId]);

    const TrendIcon = ({ isBetter, diff }: { isBetter: boolean | null, diff: number }) => {
        if (Math.abs(diff) < 1e-6) return <Minus className="h-4 w-4 text-muted-foreground" />;
        
        const Icon = diff > 0 ? ArrowUp : ArrowDown;
        let color;
        if (isBetter === null) {
            color = "text-muted-foreground";
        } else {
            color = isBetter ? "text-emerald-500" : "text-red-500";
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
                 <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 xl:grid-cols-4 gap-4">
                    {data.map(item => {
                         const trendColorClass = item.comparison.isBetter === null 
                            ? 'text-muted-foreground'
                            : item.comparison.isBetter 
                            ? 'text-emerald-500'
                            : 'text-red-500';

                        return (
                            <Card key={item.businessType}>
                                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                                    <CardTitle className="text-sm font-medium text-current/70" title={item.businessType}>
                                        {item.businessType}
                                    </CardTitle>
                                </CardHeader>
                                <CardContent>
                                    <div className="text-2xl font-bold">
                                        {formatKpiValue(item.currentValue, kpiId)}
                                    </div>
                                    <div className="flex items-center text-xs mt-1">
                                        <p className={cn("font-semibold", trendColorClass)}>
                                            <span className="inline-flex items-center">
                                                <TrendIcon isBetter={item.comparison.isBetter} diff={item.comparison.diff}/>
                                                {item.comparison.change}
                                            </span>
                                            <span className="ml-1 font-normal text-current/60">{item.comparison.changePerc}</span>
                                        </p>
                                    </div>
                                    <p className="text-xs text-muted-foreground mt-2">
                                        上期: {formatKpiValue(item.previousValue, kpiId)}
                                    </p>
                                </CardContent>
                            </Card>
                        )
                    })}
                 </div>
            </CardContent>
        </Card>
    );
};

const RatioOverviewCard = ({ title, description, kpiId, colorFn, positiveChangeIs }: { title: string, description: string, kpiId: KpiKey, colorFn: (value: number) => string, positiveChangeIs: 'increase' | 'decrease' }) => {
    const { processedData, analysisMode } = useDashboard();

    const data = useMemo(() => {
        const currentData = (analysisMode === 'pop' ? processedData?.popSummary : processedData?.summary)?.byBusinessType;
        const previousData = processedData?.compareSummary?.byBusinessType;

        if (!currentData) return [];
        const previousMap = new Map(previousData?.map(d => [d.businessType, d.kpis[kpiId]]));
        
        return currentData.map(d => {
            const currentValue = d.kpis[kpiId];
            const prevValue = previousMap.get(d.businessType);
            const isWorsened = prevValue !== undefined ? (positiveChangeIs === 'decrease' ? currentValue > prevValue : currentValue < prevValue) : null;
            return {
                businessType: d.businessType,
                value: currentValue,
                isWorsened,
            }
        }).sort((a, b) => b.value - a.value);

    }, [processedData, analysisMode, kpiId, positiveChangeIs]);

    return (
        <Card>
            <CardHeader>
                <CardTitle>{title}</CardTitle>
                <CardDescription>{description}</CardDescription>
            </CardHeader>
            <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 xl:grid-cols-4 gap-4">
                    {data.map(item => {
                        const indicatorColor = colorFn(item.value);
                        return (
                            <Card key={item.businessType}>
                            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                                <CardTitle className="text-sm font-medium text-current/70" title={item.businessType}>{item.businessType}</CardTitle>
                                {item.isWorsened && (
                                    <TooltipProvider>
                                        <Tooltip>
                                        <TooltipTrigger>
                                            <TrendingDown className="h-5 w-5 text-red-500" />
                                        </TooltipTrigger>
                                        <TooltipContent>
                                            <p>{KPIS[kpiId].name}环比恶化</p>
                                        </TooltipContent>
                                        </Tooltip>
                                    </TooltipProvider>
                                )}
                            </CardHeader>
                            <CardContent>
                                <div
                                    className="text-2xl font-bold"
                                    style={{ color: indicatorColor }}
                                >
                                    {formatKpiValue(item.value, kpiId)}
                                </div>
                                <div
                                    className="relative h-1.5 w-full overflow-hidden rounded-full bg-secondary mt-2"
                                    title={`${KPIS[kpiId].name}: ${formatKpiValue(item.value, kpiId)}`}
                                >
                                    <div
                                        className="h-full rounded-full"
                                        style={{ width: `${Math.min(Math.abs(item.value), 120)}%`, backgroundColor: indicatorColor }}
                                    />
                                </div>
                            </CardContent>
                            </Card>
                        );
                    })}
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
    return (
        <div className="space-y-6">
            <RatioOverviewCard
                title="满期赔付率概览"
                description="按业务类型展示赔付风险等级，并高亮环比恶化的业务"
                kpiId="loss_ratio"
                colorFn={getDynamicColorByLossRatio}
                positiveChangeIs="decrease"
            />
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

const ContributionAnalysisTab = () => {
    return (
        <div className="space-y-6">
            <RatioOverviewCard
                title="满期边贡率"
                description="业务盈利能力的最终体现，越高越好"
                kpiId="marginal_contribution_ratio"
                colorFn={(val) => getDynamicColorByVCR(100 - val)}
                positiveChangeIs="increase"
            />
            <RatioOverviewCard
                title="变动成本率"
                description="业务的直接成本，越低越好"
                kpiId="variable_cost_ratio"
                colorFn={getDynamicColorByVCR}
                positiveChangeIs="decrease"
            />
            <TrendAnalysisCard
                title="满期边贡额"
                description="对比各业务线满期边贡额的环比变化"
                kpiId="marginal_contribution_amount"
            />
             <TrendAnalysisCard
              title="单均边贡额"
              description="对比各业务线单均边贡额的环比变化"
              kpiId="avg_marginal_contribution_per_policy"
            />
        </div>
    );
};


export default function ThematicAnalysis() {
    const { status } = useDashboard();
    if (status !== 'ready') return null;

    return (
        <div>
            <h2 className="text-xl font-bold tracking-tight mb-4">专题分析</h2>
            <Tabs defaultValue="premium">
                <TabsList className="grid w-full grid-cols-3 mb-4">
                    <TabsTrigger value="premium">保费分析</TabsTrigger>
                    <TabsTrigger value="loss">赔付分析</TabsTrigger>
                    <TabsTrigger value="contribution">边贡分析</TabsTrigger>
                </TabsList>
                <TabsContent value="premium">
                    <PremiumAnalysisTab />
                </TabsContent>
                <TabsContent value="loss">
                    <LossAnalysisTab />
                </TabsContent>
                 <TabsContent value="contribution">
                    <ContributionAnalysisTab />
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
