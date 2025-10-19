// src/components/dashboard/thematic-analysis.tsx
"use client";

import { useMemo } from 'react';
import { useDashboard } from '@/hooks/use-dashboard';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Progress } from '@/components/ui/progress';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { AlertTriangle, ArrowDown, ArrowUp, CheckCircle, Info, TrendingDown } from 'lucide-react';
import { getLossRatioStatus } from '@/lib/colors';
import { KPIS } from '@/lib/kpi-config';
import { getComparisonMetrics, formatKpiValue } from '@/lib/data';
import type { LossRatioByBiz, LossRatioStatus, KpiKey } from '@/lib/types';
import { cn } from '@/lib/utils';


const lossRatioStatusConfig: Record<LossRatioStatus, { label: string, color: string, icon: React.ReactNode }> = {
    danger: { label: '危险', color: 'bg-red-500', icon: <AlertTriangle className="h-4 w-4 text-red-600" /> },
    warning: { label: '预警', color: 'bg-orange-400', icon: <AlertTriangle className="h-4 w-4 text-orange-500" /> },
    healthy: { label: '健康', color: 'bg-blue-500', icon: <CheckCircle className="h-4 w-4 text-blue-600" /> },
    excellent: { label: '优秀', color: 'bg-green-500', icon: <CheckCircle className="h-4 w-4 text-green-600" /> },
    neutral: { label: '无数据', color: 'bg-gray-300', icon: <Info className="h-4 w-4 text-gray-500" /> },
};


const LossRatioOverview = ({ data }: { data: LossRatioByBiz[] }) => {
    return (
        <div className="space-y-4">
            {data.map(item => {
                const config = lossRatioStatusConfig[item.status];
                return (
                    <TooltipProvider key={item.businessType}>
                        <Tooltip>
                            <TooltipTrigger asChild>
                                <div className="grid grid-cols-[150px,1fr,80px] items-center gap-4 text-sm">
                                    <div className="truncate font-medium">{item.businessType}</div>
                                    <Progress value={item.lossRatio > 100 ? 100 : item.lossRatio} className="h-3" indicatorClassName={config.color} />
                                    <div className="flex items-center justify-end gap-2 font-semibold">
                                        {item.isWorsened && <TrendingDown className="h-4 w-4 text-red-500" />}
                                        <span className={cn(
                                            item.status === 'danger' && 'text-red-600',
                                            item.status === 'warning' && 'text-orange-500'
                                        )}>{item.lossRatio.toFixed(1)}%</span>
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
                    <TabsTrigger value="premium" disabled>保费分析</TabsTrigger>
                    <TabsTrigger value="loss">赔付分析</TabsTrigger>
                    <TabsTrigger value="expense" disabled>费用分析</TabsTrigger>
                    <TabsTrigger value="contribution" disabled>边贡分析</TabsTrigger>
                </TabsList>
                <TabsContent value="loss">
                    <LossAnalysisTab />
                </TabsContent>
            </Tabs>
        </div>
    );
}

// Add a new CSS class to tailwind.config.ts if you want to use it
const progressIndicatorColors = {
    danger: 'bg-red-500',
    warning: 'bg-orange-400',
    healthy: 'bg-blue-500',
    excellent: 'bg-green-500',
    neutral: 'bg-gray-300',
}

// Extend Progress component to accept indicator color class
declare module 'react' {
    interface HTMLAttributes<T> extends AriaAttributes, DOMAttributes<T> {
        indicatorClassName?: string;
    }
}

// Add this to your ui/progress.tsx if you want to make it permanent
// This is a local extension for now
const originalIndicator = Progress.render().type.prototype.render;
Progress.render().type.prototype.render = function() {
    const { indicatorClassName, ...props } = this.props;
    const originalElement = originalIndicator.call(this);
    if (indicatorClassName) {
        return (
            <div {...originalElement.props}>
                <div 
                    className={cn(originalElement.props.children.props.className, indicatorClassName)} 
                    style={originalElement.props.children.props.style}
                />
            </div>
        );
    }
    return originalElement;
}
