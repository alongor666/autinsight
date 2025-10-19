// src/components/dashboard/thematic-analysis.tsx
"use client";

import React, { useMemo } from 'react';
import { useDashboard } from '@/hooks/use-dashboard';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Progress } from '@/components/ui/progress';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { AlertTriangle, ArrowDown, ArrowUp, CheckCircle, Info, TrendingDown, ShieldAlert } from 'lucide-react';
import { getLossRatioStatus, getDynamicColorByLossRatio, getPremiumProgressStatus, getDynamicColorByPremiumProgress } from '@/lib/colors';
import { KPIS } from '@/lib/kpi-config';
import { getComparisonMetrics, formatKpiValue } from '@/lib/data';
import type { LossRatioByBiz, LossRatioStatus, PremiumProgressStatus, PremiumProgressByBiz, KpiKey } from '@/lib/types';
import { cn } from '@/lib/utils';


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
    return (
        <div className="space-y-4">
            {data.map(item => {
                const config = lossRatioStatusConfig[item.status];
                const indicatorColor = getDynamicColorByLossRatio(item.lossRatio);
                return (
                    <TooltipProvider key={item.businessType}>
                        <Tooltip>
                            <TooltipTrigger asChild>
                                <div className="grid grid-cols-[150px,1fr,80px] items-center gap-4 text-sm">
                                    <div className="truncate font-medium">{item.businessType}</div>
                                    <Progress value={item.lossRatio > 100 ? 100 : item.lossRatio} indicatorClassName="transition-all duration-500" indicatorStyle={{ backgroundColor: indicatorColor }} />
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
    );
};

const PremiumProgressOverview = ({ data }: { data: PremiumProgressByBiz[] }) => {
    return (
        <div className="space-y-4">
            {data.map(item => {
                const config = premiumProgressStatusConfig[item.status];
                const indicatorColor = getDynamicColorByPremiumProgress(item.progressRate);
                return (
                    <TooltipProvider key={item.businessType}>
                        <Tooltip>
                            <TooltipTrigger asChild>
                                <div className="grid grid-cols-[150px,1fr,80px] items-center gap-4 text-sm">
                                    <div className="truncate font-medium">{item.businessType}</div>
                                    <Progress value={item.progressRate > 120 ? 120 : item.progressRate} indicatorClassName="transition-all duration-500" indicatorStyle={{ backgroundColor: indicatorColor }} />
                                    <div className="flex items-center justify-end gap-2 font-semibold">
                                        {item.isWorsened && <TrendingDown className="h-4 w-4 text-red-500" />}
                                        <span style={{ color: indicatorColor }}>
                                            {item.progressRate.toFixed(1)}%
                                        </span>
                                    </div>
                                </div>
                            </TooltipTrigger>
                            <TooltipContent>
                                <p>{item.businessType}</p>
                                <p>保费时间进度达成率: {item.progressRate.toFixed(1)}%</p>
                                <p>状态: {config.label}</p>
                            </TooltipContent>
                        </Tooltip>
                    </TooltipProvider>
                );
            })}
        </div>
    );
};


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

const PremiumAnalysisTab = () => {
    const { processedData, analysisMode } = useDashboard();

    const premiumProgressData: PremiumProgressByBiz[] = useMemo(() => {
        const kpiId: KpiKey = 'premium_time_progress_achievement_rate';
        const currentData = (analysisMode === 'pop' ? processedData?.popSummary : processedData?.summary)?.byBusinessType;
        const previousData = processedData?.compareSummary?.byBusinessType;

        if (!currentData) return [];
        const previousMap = new Map(previousData?.map(d => [d.businessType, d.kpis[kpiId]]));
        
        return currentData.map(d => {
            const progressRate = d.kpis[kpiId];
            const prevProgressRate = previousMap.get(d.businessType);
            const isWorsened = prevProgressRate !== undefined ? progressRate < prevProgressRate : null;
            return {
                businessType: d.businessType,
                progressRate,
                status: getPremiumProgressStatus(progressRate),
                isWorsened,
            }
        }).sort((a, b) => b.progressRate - a.progressRate);

    }, [processedData, analysisMode]);

    return (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <Card className="lg:col-span-1">
                <CardHeader>
                    <CardTitle>保费时间进度达成率概览</CardTitle>
                    <CardDescription>按业务类型展示保费进度风险等级</CardDescription>
                </CardHeader>
                <CardContent>
                    <PremiumProgressOverview data={premiumProgressData} />
                </CardContent>
            </Card>
            <div className="lg:col-span-2 space-y-6">
                <DrillDownTable title="签单保费分析" kpiId="premium_written" />
                <DrillDownTable title="保单件数分析" kpiId="policy_count" />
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
