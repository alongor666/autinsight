// src/components/dashboard/charts/radar-chart.tsx
"use client";

import React, { useMemo } from 'react';
import {
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
  Legend,
  Tooltip,
  ResponsiveContainer
} from 'recharts';
import { KPIS } from '@/lib/kpi-config';
import type { KpiKey, KpiValues, ProcessedBusinessData } from '@/lib/types';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { formatKpiValue } from '@/lib/data';

/**
 * =================================================================
 * 数据归一化规则 (Data Normalization Rules) - 可在此处修改
 * =================================================================
 * 
 * 雷达图需要在同一尺度下比较不同量纲的指标，因此需要将每个指标的原始值转换为0-100的得分。
 * 
 * 1. 找到基准范围 (Find Benchmark Range):
 *    - 对于每个指标，我们会在一个参考数据集（通常是“全业务类型”的集合）中找到其最大值(max)和最小值(min)。
 * 
 * 2. 计算得分 (Calculate Score):
 *    - 使用线性插值法 (lerp) 将原始值 (value) 映射到0-100的范围。
 * 
 * 3. 指标方向性 (KPI Directionality):
 *    - 正向指标 (越高越好, 如“满期边贡额”):
 *      - 公式: `score = (value - min) / (max - min) * 100`
 *      - 值越高，得分越高。
 *    - 逆向指标 (越低越好, 如“满期赔付率”):
 *      - 公式: `score = (1 - (value - min) / (max - min)) * 100`
 *      - 值越低，得分越高。
 * 
 * 4. 边界处理 (Edge Cases):
 *    - 如果 (max - min) 为0，即所有参考值都一样，则所有得分都为50。
 *    - 如果 value 超出 [min, max] 范围，得分将被限制在 [0, 100] 区间内，以保证图表形态稳定。
 */

// 指标配置
const RADAR_DIMENSIONS: KpiKey[] = [
    'marginal_contribution_amount',
    'premium_time_progress_achievement_rate',
    'loss_ratio',
    'expense_ratio',
    'claim_frequency',
    'avg_loss_per_case',
    'avg_premium_per_policy'
];

const normalizeValue = (value: number, min: number, max: number, positiveIsBetter: boolean): number => {
    if (max - min === 0) return 50;
    const normalized = (value - min) / (max - min);
    const score = positiveIsBetter ? normalized * 100 : (1 - normalized) * 100;
    return Math.max(0, Math.min(100, score)); // Clamp between 0 and 100
};

const getChartData = (
    currentData: KpiValues, 
    baselineData: KpiValues,
    benchmarkDataset: ProcessedBusinessData[],
    kpiIdMapping: Record<KpiKey, KpiKey> = {}
) => {
    
    // First, find min/max for each dimension from the benchmark dataset
    const ranges = RADAR_DIMENSIONS.reduce((acc, key) => {
        const values = benchmarkDataset.map(d => d.kpis[key] as number).filter(v => isFinite(v));
        acc[key] = {
            min: Math.min(...values),
            max: Math.max(...values),
        };
        return acc;
    }, {} as Record<KpiKey, { min: number, max: number }>);
    
    // Then, create the data points for the chart
    const data = RADAR_DIMENSIONS.map(key => {
        const kpi = KPIS[key];
        if (!kpi) return null;

        const range = ranges[key];
        const positiveIsBetter = kpi.positiveChangeIs === 'increase';

        const currentKpiKey = kpiIdMapping[key] || key;

        return {
            subject: kpi.shortName || kpi.name,
            current: normalizeValue(currentData[currentKpiKey] as number, range.min, range.max, positiveIsBetter),
            baseline: normalizeValue(baselineData[key] as number, range.min, range.max, positiveIsBetter),
            fullMark: 100,
            // For tooltip
            originalCurrent: currentData[currentKpiKey],
            originalBaseline: baselineData[key],
            kpiId: key
        };
    }).filter(Boolean);

    return data;
};

const CustomTooltipContent = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
        const data = payload[0].payload;
        const kpiId = data.kpiId;
        return (
            <div className="p-3 bg-background/90 border rounded-lg shadow-lg text-sm min-w-[250px] backdrop-blur-sm">
                <p className="font-bold mb-2 border-b pb-1">{data.subject}</p>
                 <div className="grid grid-cols-[auto,1fr] gap-x-4">
                    <span className="text-blue-500 font-semibold">当前:</span>
                    <span className="font-bold text-right">{formatKpiValue(data.originalCurrent, kpiId)}</span>
                    <span className="text-gray-500 font-semibold">基线:</span>
                    <span className="font-bold text-right">{formatKpiValue(data.originalBaseline, kpiId)}</span>
                </div>
            </div>
        );
    }
    return null;
};


interface RadarChartCardProps {
    title: string;
    description: string;
    currentData: KpiValues;
    baselineData: KpiValues;
    benchmarkDataset: ProcessedBusinessData[];
    kpiIdMapping?: Record<KpiKey, KpiKey>;
}

export default function RadarChartCard({ title, description, currentData, baselineData, benchmarkDataset, kpiIdMapping }: RadarChartCardProps) {

    const chartData = useMemo(() => {
        return getChartData(currentData, baselineData, benchmarkDataset, kpiIdMapping);
    }, [currentData, baselineData, benchmarkDataset, kpiIdMapping]);

    return (
        <Card className="mt-6">
            <CardHeader>
                <CardTitle>{title}</CardTitle>
                <CardDescription>{description}</CardDescription>
            </CardHeader>
            <CardContent>
                 <div className="h-[400px]">
                    <ResponsiveContainer width="100%" height="100%">
                        <RadarChart cx="50%" cy="50%" outerRadius="80%" data={chartData}>
                            <PolarGrid />
                            <PolarAngleAxis dataKey="subject" tick={{ fontSize: 12 }} />
                            <PolarRadiusAxis angle={30} domain={[0, 100]} tick={false} axisLine={false} />
                            <Tooltip content={<CustomTooltipContent />} />
                            <Radar name="当前范围" dataKey="current" stroke="hsl(var(--primary))" fill="hsl(var(--primary))" fillOpacity={0.6} />
                            <Radar name="车险整体" dataKey="baseline" stroke="hsl(var(--muted-foreground))" fill="hsl(var(--muted-foreground))" fillOpacity={0.2} strokeDasharray="3 3"/>
                            <Legend />
                        </RadarChart>
                    </ResponsiveContainer>
                </div>
            </CardContent>
        </Card>
    );
}
