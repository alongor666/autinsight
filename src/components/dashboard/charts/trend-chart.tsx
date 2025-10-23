// src/components/dashboard/charts/trend-chart.tsx
"use client";

import { useMemo, useState } from 'react';
import { Bar, BarChart, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis, LabelList, Cell } from 'recharts';
import { CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { useDashboard } from '@/hooks/use-dashboard';
import { KPIS } from '@/lib/kpi-config';
import { formatKpiValue } from '@/lib/data';
import type { KpiKey, ProcessedBusinessData, TrendData } from '@/lib/types';
import { getDynamicColorByVCR } from '@/lib/colors';
import { CustomTooltip } from './custom-tooltip';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import ChartTableView from './chart-table-view';


interface TrendChartProps {
  selectedKpi: KpiKey;
  setSelectedKpi: (kpi: KpiKey) => void;
}

const TrendChartComponent = ({ data, kpi }: { data: any[], kpi: KpiKey }) => {
    const { analysisMode } = useDashboard();
    const isRatioOrAverage = KPIS[kpi].type === 'ratio' || KPIS[kpi].type === 'average' || KPIS[kpi].type === 'index';
    const ChartComponent = isRatioOrAverage ? LineChart : BarChart;
    
    return (
        <div className="h-[400px]">
            <ResponsiveContainer width="100%" height="100%">
                <ChartComponent data={data} margin={{ top: 20, right: 20, left: 20, bottom: 5 }}>
                <XAxis dataKey="periodLabel" tick={{ fontSize: 12 }} />
                <YAxis 
                    tickFormatter={(v) => formatKpiValue(v, kpi, true)}
                    tick={{ fontSize: 12 }}
                    axisLine={false}
                />
                <Tooltip content={<CustomTooltip primaryKpi={kpi} showExtraKpis={false} />} />
                <Legend />
                {isRatioOrAverage ? (
                    <Line type="monotone" dataKey={`value`} name={KPIS[kpi].name} stroke="hsl(var(--primary))" strokeWidth={2} dot={{ r: 4 }} />
                ) : (
                    <Bar dataKey={`value`} name={KPIS[kpi].name} fill="hsl(var(--primary))">
                    {data.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={getDynamicColorByVCR(entry.vcr)} />
                    ))}
                    <LabelList
                        dataKey="value"
                        position="top"
                        offset={5}
                        className="fill-foreground text-xs"
                        formatter={(value: number) => formatKpiValue(value, kpi, false)}
                    />
                    </Bar>
                )}
                </ChartComponent>
            </ResponsiveContainer>
        </div>
    )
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
            <div className="flex justify-start mb-4">
                 <TabsList>
                    <TabsTrigger value="12_weeks">最近12周</TabsTrigger>
                    <TabsTrigger value="full_year">全年各周</TabsTrigger>
                 </TabsList>
            </div>
            <TabsContent value="12_weeks">
                <Tabs defaultValue="chart" className="w-full">
                    <div className="flex justify-end">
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
                    <div className="flex justify-end">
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
