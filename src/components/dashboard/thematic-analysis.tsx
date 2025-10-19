
// src/components/dashboard/thematic-analysis.tsx
"use client";

import React, { useMemo } from 'react';
import { useDashboard } from '@/hooks/use-dashboard';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { AlertTriangle, ArrowDown, ArrowUp, CheckCircle, Info, TrendingDown, ShieldAlert, Goal } from 'lucide-react';
import { getLossRatioStatus, getDynamicColorByLossRatio, getPremiumProgressStatus, getDynamicColorByPremiumProgress } from '@/lib/colors';
import { KPIS } from '@/lib/kpi-config';
import { getComparisonMetrics, formatKpiValue, safeDivide } from '@/lib/data';
import type { LossRatioByBiz, LossRatioStatus, PremiumProgressStatus, PremiumProgressByBiz, KpiKey, ProcessedBusinessData } from '@/lib/types';
import { cn } from '@/lib/utils';
import { DualProgress } from '../ui/dual-progress';
import ChartTableView from './charts/chart-table-view';

const lossRatioStatusConfig: Record<LossRatioStatus, { label: string, icon: React.ReactNode }> = {
    high_danger: { label: '高危', icon: <ShieldAlert className="h-4 w-4 text-purple-600" /> },
    danger: { label: '危险', icon: <AlertTriangle className="h-4 w-4 text-red-600" /> },
    warning: { label: '预警', icon: <AlertTriangle className="h-4 w-4 text-orange-500" /> },
    healthy: { label: '健康', icon: <CheckCircle className="h-4 w-4 text-blue-600" /> },
    excellent: { label: '卓越', icon: <CheckCircle className="h-4 w-4 text-green-600" /> },
    neutral: { label: '无数据', icon: <Info className="h-4 w-4 text-gray-500" /> },
};

const premiumProgressStatusConfig: Record<PremiumProgressStatus, { label: string, icon: React.ReactNode }> = {
    high_danger: { label: '高危', icon: <ShieldAlert className="h-4 w-4 text-purple-600" /> },
    danger: { label: '危险', icon: <AlertTriangle className="h-4 w-4 text-red-600" /> },
    warning: { label: '预警', icon: <AlertTriangle className="h-4 w-4 text-orange-500" /> },
    healthy: { label: '健康', icon: <CheckCircle className="h-4 w-4 text-blue-600" /> },
    excellent: { label: '卓越', icon: <CheckCircle className="h-4 w-4 text-green-600" /> },
    neutral: { label: '无数据', icon: <Info className="h-4 w-4 text-gray-500" /> },
};


const LossRatioOverview = ({ data }: { data: LossRatioByBiz[] }) => {
    const tableData = data.map(item => ({
        businessType: item.businessType,
        kpis: { loss_ratio: item.lossRatio },
        vcr: 0, // Not needed for this table
    }));

    return (
         <Tabs defaultValue="chart" className="w-full">
            <div className="flex justify-end mb-2">
                <TabsList>
                    <TabsTrigger value="chart">图形视图</TabsTrigger>
                    <TabsTrigger value="table">表格视图</TabsTrigger>
                </TabsList>
            </div>
            <TabsContent value="chart">
                <div className="space-y-4">
                    {data.map(item => {
                        const config = lossRatioStatusConfig[item.status];
                        const indicatorColor = getDynamicColorByLossRatio(item.lossRatio);
                        return (
                            <TooltipProvider key={item.businessType}>
                                <Tooltip>
                                    <TooltipTrigger asChild>
                                        <div className="grid grid-cols-[1fr,80px] items-center gap-4 text-sm">
                                            <div className="flex flex-col gap-1">
                                                <div className="truncate font-medium">{item.businessType}</div>
                                                <DualProgress value={item.lossRatio} target={72} barColor={indicatorColor} />
                                            </div>
                                            <div className="flex items-center justify-end gap-2 font-semibold">
                                                {item.isWorsened && <TrendingDown className="h-4 w-4 text-red-500" />}
                                                <span style={{ color: indicatorColor }}>
                                                    {item.lossRatio.toFixed(1)}%
                                                </span>
                                            </div>
                                        </div>
                                    </TooltipTrigger>
                                    <TooltipContent>
                                        <p>{item.businessType}</p>
                                        <p>满期赔付率: {item.lossRatio.toFixed(1)}%</p>
                                        <p>状态: {config.label}</p>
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
                    columns={['businessType' as KpiKey, 'loss_ratio' as KpiKey]}
                    defaultSortKey='loss_ratio'
                />
            </TabsContent>
        </Tabs>
    );
};

const PremiumAnalysisTab = () => {
    const { processedData, analysisMode, premiumTargets } = useDashboard();

    const premiumProgressData: PremiumProgressByBiz[] = useMemo(() => {
        const timeProgressKpiId: KpiKey = 'premium_time_progress_achievement_rate';
        const isPopMode = analysisMode === 'pop';

        const currentData = (isPopMode ? processedData?.popSummary : processedData?.summary);
        const previousData = processedData?.compareSummary;

        if (!currentData) return [];

        const previousMap = new Map(previousData?.byBusinessType?.map(d => [d.businessType, d.kpis[timeProgressKpiId]]));
        
        return currentData.byBusinessType.map(d => {
            const annualTarget = premiumTargets[d.businessType] || 0;
            const target = isPopMode ? safeDivide(annualTarget, 52.14) : annualTarget;
            
            const achieved = d.kpis.premium_written;
            const achievementRate = safeDivide(achieved, target) * 100;
            const timeProgressRate = d.kpis[timeProgressKpiId];
            const prevTimeProgressRate = previousMap.get(d.businessType);
            const isWorsened = prevTimeProgressRate !== undefined ? timeProgressRate < prevTimeProgressRate : null;
            const gap = target - achieved;

            return {
                businessType: d.businessType,
                target,
                achieved,
                achievementRate,
                timeProgressRate,
                status: getPremiumProgressStatus(timeProgressRate),
                isWorsened,
                gap,
            }
        }).sort((a, b) => b.timeProgressRate - a.timeProgressRate);

    }, [processedData, analysisMode, premiumTargets]);

    const tableData = premiumProgressData.map(item => ({
        businessType: item.businessType,
        kpis: { 
            premium_target: item.target,
            premium_written: item.achieved,
            premium_achievement_rate: item.achievementRate,
            premium_gap: item.gap,
        },
        vcr: 0,
    }));
    
    // Dynamically define KPIs for table view
    KPIS['premium_target'] = { id: 'premium_target' as KpiKey, name: analysisMode === 'pop' ? '周度目标' : '年度目标', unit: '万元', type: 'amount', positiveChangeIs: 'increase', description: '' };
    KPIS['premium_achievement_rate'] = { id: 'premium_achievement_rate' as KpiKey, name: '保费达成率', unit: '%', type: 'ratio', positiveChangeIs: 'increase', description: '' };
    KPIS['premium_gap'] = { id: 'premium_gap' as KpiKey, name: '保费缺口', unit: '万元', type: 'amount', positiveChangeIs: 'decrease', description: '' };


    return (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <Card className="lg:col-span-1">
                <CardHeader>
                    <CardTitle>保费进度概览</CardTitle>
                    <CardDescription>对比{analysisMode === 'pop' ? '周度' : '累计'}签单保费与目标</CardDescription>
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
                             <div className="space-y-4">
                                {premiumProgressData.map(item => {
                                    if (item.target <= 0) return null;
                                    const config = premiumProgressStatusConfig[item.status];
                                    const indicatorColor = getDynamicColorByPremiumProgress(item.timeProgressRate);
                                    return (
                                        <TooltipProvider key={item.businessType}>
                                            <Tooltip>
                                                <TooltipTrigger asChild>
                                                    <div className="grid grid-cols-[1fr,100px] items-center gap-4 text-sm">
                                                        <div className="flex flex-col gap-1">
                                                            <div className="truncate font-medium flex items-center justify-between">
                                                                <span>{item.businessType}</span>
                                                                <span className="text-xs text-muted-foreground font-mono">
                                                                    {formatKpiValue(item.achieved, 'premium_written', true)} / {formatKpiValue(item.target, 'premium_written', true)}
                                                                </span>
                                                            </div>
                                                            <DualProgress value={item.achievementRate} target={100} barColor={indicatorColor} />
                                                        </div>
                                                        <div className="flex items-center justify-end gap-2 font-semibold">
                                                            {item.isWorsened && <TrendingDown className="h-4 w-4 text-red-500" />}
                                                            <span style={{ color: indicatorColor }}>
                                                                {item.achievementRate.toFixed(1)}%
                                                            </span>
                                                        </div>
                                                    </div>
                                                </TooltipTrigger>
                                                <TooltipContent>
                                                    <p className="font-bold">{item.businessType}</p>
                                                    <p>保费达成率: {item.achievementRate.toFixed(1)}%</p>
                                                    {analysisMode !== 'pop' && <p>时间进度达成率: {item.timeProgressRate.toFixed(1)}%</p>}
                                                    <p>状态: {config.label}</p>
                                                    <hr className="my-1" />
                                                    <p>累计签单: {formatKpiValue(item.achieved, 'premium_written')} 万</p>
                                                    <p>{analysisMode === 'pop' ? '周度目标' : '年度目标'}: {formatKpiValue(item.target, 'premium_written')} 万</p>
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
                                columns={['businessType' as KpiKey, 'premium_target' as KpiKey, 'premium_written' as KpiKey, 'premium_gap' as KpiKey, 'premium_achievement_rate' as KpiKey]}
                                defaultSortKey='premium_achievement_rate'
                                customCellRender={{
                                    premium_gap: (value: number) => (
                                        <span className={value > 0 ? 'text-red-500' : 'text-emerald-500'}>
                                            {formatKpiValue(value, 'premium_written')}
                                        </span>
                                    ),
                                    premium_target: (value: number) => formatKpiValue(value, 'premium_written'),
                                    premium_written: (value: number) => formatKpiValue(value, 'premium_written'),
                                }}
                            />
                        </TabsContent>
                    </Tabs>
                </CardContent>
            </Card>
            <div className="lg:col-span-2 space-y-6">
                <DrillDownTable title="签单保费分析" kpiId="premium_written" />
                <DrillDownTable title="保单件数分析" kpiId="policy_count" />
            </div>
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
                    <LossRatioOverview data={lossRatioData} />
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
            <Tabs defaultValue="loss">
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
