// src/components/dashboard/thematic-analysis.tsx
"use client";

import React, { useMemo } from 'react';
import { useDashboard } from '@/hooks/use-dashboard';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { AlertTriangle, CheckCircle, Info, ShieldAlert, TrendingDown, ArrowUp, ArrowDown } from 'lucide-react';
import { getLossRatioStatus, getDynamicColorByLossRatio, getPremiumProgressStatus, getDynamicColorByPremiumProgress } from '@/lib/colors';
import { KPIS } from '@/lib/kpi-config';
import { formatKpiValue, getComparisonMetrics } from '@/lib/data';
import type { LossRatioStatus, KpiKey } from '@/lib/types';
import ChartTableView from './charts/chart-table-view';

const lossRatioStatusConfig: Record<LossRatioStatus, { label: string, icon: React.ReactNode }> = {
    high_danger: { label: '高危', icon: <ShieldAlert className="h-4 w-4 text-purple-600" /> },
    danger: { label: '危险', icon: <AlertTriangle className="h-4 w-4 text-red-600" /> },
    warning: { label: '预警', icon: <AlertTriangle className="h-4 w-4 text-orange-500" /> },
    healthy: { label: '健康', icon: <CheckCircle className="h-4 w-4 text-blue-600" /> },
    excellent: { label: '卓越', icon: <CheckCircle className="h-4 w-4 text-green-600" /> },
    neutral: { label: '无数据', icon: <Info className="h-4 w-4 text-gray-500" /> },
};

const TimeProgressAnalysisCard = ({ title, description, objectiveKpi }: { title: string, description: string, objectiveKpi: KpiKey }) => {
    const { processedData, analysisMode } = useDashboard();

    const data = useMemo(() => {
        const currentData = (analysisMode === 'pop' ? processedData?.popSummary : processedData?.summary);
        if (!currentData) return [];

        return currentData.byBusinessType.map(d => {
            const timeProgressRate = d.kpis[objectiveKpi];
            return {
                businessType: d.businessType,
                timeProgressRate,
                status: getPremiumProgressStatus(timeProgressRate),
                kpis: d.kpis,
                vcr: d.vcr,
            };
        }).sort((a,b) => b.timeProgressRate - a.timeProgressRate);

    }, [processedData, analysisMode, objectiveKpi]);

    const tableData = useMemo(() => data.map(d => ({
        businessType: d.businessType,
        kpis: { [objectiveKpi]: d.timeProgressRate },
        vcr: d.vcr,
    })), [data, objectiveKpi]);

    return (
        <Card>
            <CardHeader>
                <CardTitle>{title}</CardTitle>
                <CardDescription>{description}</CardDescription>
            </CardHeader>
            <CardContent>
                <Tabs defaultValue="chart">
                     <div className="flex justify-end mb-2">
                        <TabsList>
                            <TabsTrigger value="chart">图形视图</TabsTrigger>
                            <TabsTrigger value="table">表格视图</TabsTrigger>
                        </TabsList>
                    </div>
                    <TabsContent value="chart">
                        <div className="space-y-4 max-h-[500px] overflow-y-auto pr-4">
                            {data.map(item => {
                                const config = getPremiumProgressStatus(item.timeProgressRate);
                                const indicatorColor = getDynamicColorByPremiumProgress(item.timeProgressRate);
                                return (
                                     <TooltipProvider key={item.businessType}>
                                        <Tooltip>
                                            <TooltipTrigger asChild>
                                                <div className="grid grid-cols-[1fr,100px] items-center gap-4 text-sm">
                                                    <div className="flex flex-col gap-1">
                                                        <div className="truncate font-medium">{item.businessType}</div>
                                                        <div className="relative h-2 w-full overflow-hidden rounded-full bg-secondary">
                                                            <div 
                                                                className="h-full"
                                                                style={{ 
                                                                    width: `${Math.min(item.timeProgressRate, 130)}%`, // Cap width at 130% for visual sanity
                                                                    backgroundColor: indicatorColor 
                                                                }}
                                                            />
                                                            <div 
                                                                className="absolute top-0 h-full w-0.5 bg-foreground/50 z-10"
                                                                style={{ left: `${100 / 130 * 100}%` }} // Position target line relative to capped width
                                                            />
                                                        </div>
                                                    </div>
                                                    <div className="flex items-center justify-end gap-2 font-semibold">
                                                        <span style={{ color: indicatorColor }}>
                                                            {item.timeProgressRate.toFixed(1)}%
                                                        </span>
                                                    </div>
                                                </div>
                                            </TooltipTrigger>
                                            <TooltipContent>
                                                <p className="font-bold">{item.businessType}</p>
                                                <p>{KPIS[objectiveKpi].name}: {item.timeProgressRate.toFixed(1)}%</p>
                                                <p>状态: {config}</p>
                                            </TooltipContent>
                                        </Tooltip>
                                    </TooltipProvider>
                                )
                            })}
                        </div>
                    </TabsContent>
                    <TabsContent value="table">
                        <ChartTableView
                            data={tableData}
                            columns={['businessType' as KpiKey, objectiveKpi]}
                            defaultSortKey={objectiveKpi}
                            customCellRender={{
                                [objectiveKpi]: (value: number) => (
                                    <span style={{ color: getDynamicColorByPremiumProgress(value) }}>
                                        {formatKpiValue(value, objectiveKpi)}
                                    </span>
                                )
                            }}
                        />
                    </TabsContent>
                </Tabs>
            </CardContent>
        </Card>
    )
}

const PremiumAnalysisTab = () => {
    return (
        <div className="space-y-6">
            <TimeProgressAnalysisCard 
                title="保费进度分析"
                description="衡量各业务线保费收入相对于时间流逝的快慢"
                objectiveKpi="premium_time_progress_achievement_rate"
            />
            <TimeProgressAnalysisCard 
                title="保单件数进度分析"
                description="衡量保单件数增长速度与时间流逝速度的对比"
                objectiveKpi="policy_count_time_progress_achievement_rate"
            />
            <TimeProgressAnalysisCard 
                title="单均保费进度分析"
                description="衡量单均保费提升速度与时间流逝速度的对比"
                objectiveKpi="avg_premium_per_policy_time_progress_achievement_rate"
            />
        </div>
    )
}

const DrillDownTable = ({ title, kpiId }: { title: string, kpiId: KpiKey }) => {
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
        }).filter(d => d.comparison.isBetter === false) // only show worsened
          .sort((a,b) => a.comparison.diff - b.comparison.diff);

    }, [processedData, analysisMode, kpiId]);

    if (data.length === 0) {
        return (
            <Card>
                <CardHeader>
                    <CardTitle className="text-base">{title}</CardTitle>
                </CardHeader>
                <CardContent>
                    <p className="text-sm text-muted-foreground">所有业务线在此指标上表现平稳或改善。</p>
                </CardContent>
            </Card>
        )
    }

    return (
        <Card>
            <CardHeader>
                <CardTitle className="text-base">{title}</CardTitle>
                 <CardDescription>识别在此项指标上环比恶化的业务</CardDescription>
            </CardHeader>
            <CardContent>
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>业务类型</TableHead>
                            <TableHead className="text-right">当期值</TableHead>
                            <TableHead className="text-right">环比变化</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {data.map(item => (
                            <TableRow key={item.businessType}>
                                <TableCell className="font-medium">{item.businessType}</TableCell>
                                <TableCell className="text-right">{formatKpiValue(item.currentValue, kpiId)}</TableCell>
                                <TableCell className="text-right font-semibold text-red-500">
                                    <span className="flex items-center justify-end gap-1">
                                        {item.comparison.diff > 0 ? <ArrowUp/> : <ArrowDown/>}
                                        {item.comparison.change} {item.comparison.changePerc}
                                    </span>
                                </TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
            </CardContent>
        </Card>
    );
};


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
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <Card className="lg:col-span-1">
                <CardHeader>
                    <CardTitle>满期赔付率概览</CardTitle>
                    <CardDescription>按业务类型展示赔付风险等级</CardDescription>
                </CardHeader>
                <CardContent>
                    <div className="space-y-4">
                        {lossRatioData.map(item => {
                            const config = lossRatioStatusConfig[item.status];
                            const indicatorColor = getDynamicColorByLossRatio(item.lossRatio);
                            return (
                                <div key={item.businessType} className="grid grid-cols-[1fr,80px] items-center gap-4 text-sm">
                                    <div className="flex flex-col gap-1">
                                        <div className="truncate font-medium">{item.businessType}</div>
                                        <div 
                                            className="relative h-2 w-full overflow-hidden rounded-full bg-secondary"
                                            title={`赔付率: ${item.lossRatio.toFixed(1)}%`}
                                        >
                                            <div 
                                                className="h-full" 
                                                style={{ width: `${Math.min(item.lossRatio, 100)}%`, backgroundColor: indicatorColor }}
                                            />
                                        </div>
                                    </div>
                                    <div className="flex items-center justify-end gap-2 font-semibold">
                                        {item.isWorsened && <TrendingDown className="h-4 w-4 text-red-500" />}
                                        <span style={{ color: indicatorColor }}>
                                            {item.lossRatio.toFixed(1)}%
                                        </span>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </CardContent>
            </Card>
            <div className="lg:col-span-2 space-y-6">
                <DrillDownTable title="案均赔款分析" kpiId="avg_loss_per_case" />
                <DrillDownTable title="满期出险率分析" kpiId="claim_frequency" />
            </div>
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
