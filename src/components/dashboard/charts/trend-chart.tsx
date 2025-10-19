// src/components/dashboard/charts/trend-chart.tsx
"use client";

import { useState, useMemo } from 'react';
import { Bar, BarChart, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis, LabelList, Cell } from 'recharts';
import { CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useDashboard } from '@/hooks/use-dashboard';
import { KPIS, CHARTABLE_KPI_IDS } from '@/lib/kpi-config';
import { formatKpiValue } from '@/lib/data';
import type { KpiKey, TrendData, ProcessedBusinessData } from '@/lib/types';
import { getDynamicColorByVCR } from '@/lib/colors';
import { CustomTooltip } from './custom-tooltip';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import ChartTableView from './chart-table-view';

export default function TrendChart() {
  const { trendData, analysisMode } = useDashboard();
  const [selectedKpi, setSelectedKpi] = useState<KpiKey>('premium_written');

  const kpi = KPIS[selectedKpi];
  const isRatioOrAverage = kpi.type === 'ratio' || kpi.type === 'average' || kpi.type === 'index';
  
  const dataKey = analysisMode === 'pop' ? 'pop_kpis' : 'ytd_kpis';

  const chartData = useMemo(() => {
    return trendData?.map(d => ({
      periodLabel: d.periodLabel.replace('年第', '-W'),
      value: d[dataKey][selectedKpi],
      ...d // Pass all data to tooltip
    })) || [];
  }, [trendData, selectedKpi, dataKey]);

  const tableData: ProcessedBusinessData[] = useMemo(() => {
    return trendData?.map(d => ({
        businessType: d.periodLabel, // Use period label as the "businessType" for the table rows
        kpis: d[dataKey],
        vcr: d.vcr,
    })) || [];
  }, [trendData, dataKey]);

  const ChartComponent = isRatioOrAverage ? LineChart : BarChart;

  return (
    <>
      <CardHeader>
        <div className="flex justify-between items-start">
            <div>
                <CardTitle>指标趋势分析</CardTitle>
                <CardDescription>追踪单个核心指标在连续时间周期内的表现</CardDescription>
            </div>
            <Select value={selectedKpi} onValueChange={(v) => setSelectedKpi(v as KpiKey)}>
                <SelectTrigger className="w-48">
                    <SelectValue placeholder="选择指标" />
                </SelectTrigger>
                <SelectContent>
                    {CHARTABLE_KPI_IDS.map(id => <SelectItem key={id} value={id}>{KPIS[id].name}</SelectItem>)}
                </SelectContent>
            </Select>
        </div>
      </CardHeader>
      <CardContent>
        <Tabs defaultValue="chart" className="w-full">
            <div className="flex justify-end">
                <TabsList>
                    <TabsTrigger value="chart">图形视图</TabsTrigger>
                    <TabsTrigger value="table">表格视图</TabsTrigger>
                </TabsList>
            </div>
            <TabsContent value="chart">
                <div className="h-[400px]">
                <ResponsiveContainer width="100%" height="100%">
                    <ChartComponent data={chartData} margin={{ top: 20, right: 20, left: 20, bottom: 5 }}>
                    <XAxis dataKey="periodLabel" tick={{ fontSize: 12 }} />
                    <YAxis 
                        tickFormatter={(v) => formatKpiValue(v, selectedKpi, true)}
                        tick={{ fontSize: 12 }}
                        axisLine={false}
                    />
                    <Tooltip content={<CustomTooltip primaryKpi={selectedKpi} showExtraKpis={false} />} />
                    <Legend />
                    {isRatioOrAverage ? (
                        <Line type="monotone" dataKey="value" name={kpi.name} stroke="hsl(var(--primary))" strokeWidth={2} dot={{ r: 4 }} />
                    ) : (
                        <Bar dataKey="value" name={kpi.name} fill="hsl(var(--primary))">
                        {chartData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={getDynamicColorByVCR(entry.vcr)} />
                        ))}
                        <LabelList
                            dataKey="value"
                            position="top"
                            offset={5}
                            className="fill-foreground text-xs"
                            formatter={(value: number) => formatKpiValue(value, selectedKpi, false)}
                        />
                        </Bar>
                    )}
                    </ChartComponent>
                </ResponsiveContainer>
                </div>
            </TabsContent>
            <TabsContent value="table">
                <ChartTableView 
                    data={tableData}
                    columns={['businessType' as KpiKey, selectedKpi]}
                    defaultSortKey={selectedKpi}
                />
            </TabsContent>
        </Tabs>
      </CardContent>
    </>
  );
}
