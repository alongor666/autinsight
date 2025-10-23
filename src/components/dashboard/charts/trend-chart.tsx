
// src/components/dashboard/charts/trend-chart.tsx
"use client";

import { useMemo, useState } from 'react';
import { Bar, BarChart, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis, LabelList, Cell, ReferenceDot, Label as RechartsLabel } from 'recharts';
import { CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { useDashboard } from '@/hooks/use-dashboard';
import { KPIS } from '@/lib/kpi-config';
import { formatKpiValue } from '@/lib/data';
import type { KpiKey, ProcessedBusinessData, TrendData } from '@/lib/types';
import { getDynamicColorByVCR } from '@/lib/colors';
import { CustomTooltip } from './custom-tooltip';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import ChartTableView from './chart-table-view';
import { cn } from '@/lib/utils';


const calculateTrendLine = (data: { index: number; value: number }[]) => {
    if (data.length < 2) return [];
    const n = data.length;
    const sumX = data.reduce((acc, d) => acc + d.index, 0);
    const sumY = data.reduce((acc, d) => acc + d.value, 0);
    const sumXY = data.reduce((acc, d) => acc + d.index * d.value, 0);
    const sumX2 = data.reduce((acc, d) => acc + d.index * d.index, 0);

    const slope = (n * sumXY - sumX * sumY) / (n * sumX2 - sumX * sumX);
    const intercept = (sumY - slope * sumX) / n;
    
    if (!isFinite(slope) || !isFinite(intercept)) return [];

    return data.map(d => ({
        ...d,
        trendValue: intercept + slope * d.index
    }));
}


const TrendChartComponent = ({ data, kpi }: { data: any[], kpi: KpiKey }) => {
    const { analysisMode } = useDashboard();
    const isRatioOrAverage = KPIS[kpi].type === 'ratio' || KPIS[kpi].type === 'average' || KPIS[kpi].type === 'index';
    const ChartComponent = isRatioOrAverage ? LineChart : BarChart;

    const trendDataWithStats = useMemo(() => {
        if (analysisMode !== 'pop' || data.length < 2) return { data, trendLineData: [], min: null, max: null };
        
        const numericData = data.map((d, index) => ({...d, index, value: d.value as number})).filter(d => isFinite(d.value));

        if(numericData.length < 2) return { data, trendLineData: [], min: null, max: null };

        const trendLineData = calculateTrendLine(numericData);

        const min = numericData.reduce((prev, curr) => prev.value < curr.value ? prev : curr);
        const max = numericData.reduce((prev, curr) => prev.value > curr.value ? prev : curr);
        
        return { data, trendLineData, min, max };
    }, [data, analysisMode]);
    

    const renderCustomDot = (props: any) => {
        const { cx, cy, stroke, payload } = props;
        const { min, max } = trendDataWithStats;
        
        if (min && payload.periodLabel === min.periodLabel) {
            return <circle cx={cx} cy={cy} r={6} fill={stroke} stroke="white" strokeWidth={2} />;
        }
        if (max && payload.periodLabel === max.periodLabel) {
            return <circle cx={cx} cy={cy} r={6} fill={stroke} stroke="white" strokeWidth={2} />;
        }

        return <circle cx={cx} cy={cy} r={3} fill={stroke} />;
    };
    
    const yAxisDomain = useMemo(() => {
        // Scrapping the poison: Ratio and Index types are no longer selectable.
        // Logic for amount and count should always start from 0.
        // Averages might not start from 0 if it obscures the trend, but for now we enforce 0.
        return [0, 'dataMax'];
    }, []);


    return (
        <div className="h-[400px]">
            <ResponsiveContainer width="100%" height="100%">
                <ChartComponent data={trendDataWithStats.data} margin={{ top: 20, right: 20, left: 20, bottom: 5 }}>
                    <XAxis dataKey="periodLabel" tick={{ fontSize: 12 }} />
                    <YAxis 
                        tickFormatter={(v) => formatKpiValue(v, kpi, true)}
                        tick={{ fontSize: 12 }}
                        axisLine={false}
                        domain={yAxisDomain}
                    />
                    <Tooltip content={<CustomTooltip primaryKpi={kpi} showExtraKpis={false} />} />
                    <Legend />
                    {isRatioOrAverage ? (
                        <>
                            <Line 
                                type="monotone" 
                                dataKey={`value`} 
                                name={KPIS[kpi].name} 
                                stroke="hsl(var(--primary))" 
                                strokeWidth={2} 
                                dot={renderCustomDot} 
                                activeDot={{ r: 6 }}
                            />
                            {analysisMode === 'pop' && trendDataWithStats.trendLineData.length > 0 && (
                                <Line 
                                    type="linear"
                                    data={trendDataWithStats.trendLineData}
                                    dataKey="trendValue"
                                    name="趋势线"
                                    stroke="hsl(var(--chart-2))"
                                    strokeWidth={2}
                                    strokeDasharray="5 5"
                                    dot={false}
                                />
                            )}
                        </>
                    ) : (
                        <Bar dataKey={`value`} name={KPIS[kpi].name} fill="hsl(var(--primary))">
                        {trendDataWithStats.data.map((entry, index) => {
                            const { min, max } = trendDataWithStats;
                             const isMin = min && entry.periodLabel === min.periodLabel;
                             const isMax = max && entry.periodLabel === max.periodLabel;
                             const defaultColor = getDynamicColorByVCR(entry.vcr);

                             if (analysisMode === 'pop' && (isMin || isMax)) {
                                 return <Cell key={`cell-${index}`} fill={isMin ? 'hsl(var(--chart-5))' : 'hsl(var(--chart-4))'} />;
                             }
                            return <Cell key={`cell-${index}`} fill={defaultColor} />;
                        })}
                        <LabelList
                            dataKey="value"
                            position="top"
                            offset={5}
                            className="fill-foreground text-xs"
                            formatter={(value: number) => formatKpiValue(value, kpi, false)}
                        />
                        </Bar>
                    )}
                     {analysisMode === 'pop' && trendDataWithStats.min && (
                        <ReferenceDot 
                            x={trendDataWithStats.min.periodLabel} 
                            y={trendDataWithStats.min.value} 
                            r={8} 
                            fill="hsl(var(--chart-5))" 
                            stroke="white"
                        >
                            <RechartsLabel position="bottom" offset={8} className="fill-destructive text-xs font-bold">
                                最低: {formatKpiValue(trendDataWithStats.min.value, kpi)}
                            </RechartsLabel>
                        </ReferenceDot>
                    )}
                    {analysisMode === 'pop' && trendDataWithStats.max && (
                        <ReferenceDot 
                            x={trendDataWithStats.max.periodLabel} 
                            y={trendDataWithStats.max.value} 
                            r={8} 
                            fill="hsl(var(--chart-4))" 
                            stroke="white"
                        >
                             <RechartsLabel position="top" offset={8} className="fill-emerald-600 text-xs font-bold">
                                最高: {formatKpiValue(trendDataWithStats.max.value, kpi)}
                            </RechartsLabel>
                        </ReferenceDot>
                    )}
                </ChartComponent>
            </ResponsiveContainer>
        </div>
    )
}

interface TrendChartProps {
  selectedKpi: KpiKey;
  setSelectedKpi: (kpi: KpiKey) => void;
}


export default function TrendChart({ selectedKpi, setSelectedKpi }: TrendChartProps) {
  const { trendData, fullYearTrendData, analysisMode } = useDashboard();
  
  const dataKey = analysisMode === 'pop' ? 'pop_kpis' : 'ytd_kpis';

  const chartData12Weeks = useMemo(() => {
    return trendData?.map(d => ({
      periodLabel: d.periodLabel.replace('年第', '-W'),
      value: d[dataKey][selectedKpi],
      ...d
    })) || [];
  }, [trendData, selectedKpi, dataKey]);

  const chartDataFullYear = useMemo(() => {
    return fullYearTrendData?.map(d => ({
      periodLabel: d.periodLabel.replace('年第', '-W'),
      value: d[dataKey][selectedKpi],
      ...d
    })) || [];
  }, [fullYearTrendData, selectedKpi, dataKey]);


  const tableData12Weeks: Partial<ProcessedBusinessData>[] = useMemo(() => {
    return trendData?.map(d => ({
        businessType: d.periodLabel,
        kpis: d[dataKey],
        vcr: d.vcr,
    })) || [];
  }, [trendData, dataKey]);

  const tableDataFullYear: Partial<ProcessedBusinessData>[] = useMemo(() => {
    return fullYearTrendData?.map(d => ({
        businessType: d.periodLabel,
        kpis: d[dataKey],
        vcr: d.vcr,
    })) || [];
  }, [fullYearTrendData, dataKey]);

  return (
    <>
      <CardHeader>
        <div className="flex justify-between items-start">
            <div>
                <CardTitle>指标趋势分析</CardTitle>
                <CardDescription>追踪单个核心指标在连续时间周期内的表现</CardDescription>
            </div>
            {/* Control is now in parent component */}
        </div>
      </CardHeader>
      <CardContent>
        <Tabs defaultValue="12_weeks" className="w-full">
            <div className="flex justify-between items-center mb-4">
                 <TabsList>
                    <TabsTrigger value="12_weeks">最近12周</TabsTrigger>
                    <TabsTrigger value="full_year">全年各周</TabsTrigger>
                 </TabsList>
            </div>
            <TabsContent value="12_weeks">
                <Tabs defaultValue="chart" className="w-full">
                    <div className="flex justify-end mb-4">
                        <TabsList>
                            <TabsTrigger value="chart">动态图</TabsTrigger>
                            <TabsTrigger value="table">数据表</TabsTrigger>
                        </TabsList>
                    </div>
                    <TabsContent value="chart">
                        <TrendChartComponent data={chartData12Weeks} kpi={selectedKpi} />
                    </TabsContent>
                    <TabsContent value="table">
                        <ChartTableView 
                            data={tableData12Weeks}
                            columns={['businessType' as KpiKey, selectedKpi]}
                            defaultSortKey={selectedKpi}
                        />
                    </TabsContent>
                </Tabs>
            </TabsContent>
             <TabsContent value="full_year">
                <Tabs defaultValue="chart" className="w-full">
                     <div className="flex justify-end mb-4">
                        <TabsList>
                            <TabsTrigger value="chart">动态图</TabsTrigger>
                            <TabsTrigger value="table">数据表</TabsTrigger>
                        </TabsList>
                    </div>
                    <TabsContent value="chart">
                        <TrendChartComponent data={chartDataFullYear} kpi={selectedKpi} />
                    </TabsContent>
                    <TabsContent value="table">
                         <ChartTableView 
                            data={tableDataFullYear}
                            columns={['businessType' as KpiKey, selectedKpi]}
                            defaultSortKey={selectedKpi}
                        />
                    </TabsContent>
                </Tabs>
            </TabsContent>
        </Tabs>
      </CardContent>
    </>
  );
}
