// src/components/dashboard/charts/ranking-chart.tsx
"use client";

import { useState, useMemo } from 'react';
import { BarChart, Bar, ResponsiveContainer, Tooltip, XAxis, YAxis, LabelList, Cell } from 'recharts';
import { CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useDashboard } from '@/hooks/use-dashboard';
import { KPIS, CHARTABLE_KPI_IDS } from '@/lib/kpi-config';
import { formatKpiValue } from '@/lib/data';
import type { KpiKey, ProcessedBusinessData } from '@/lib/types';
import { getDynamicColorByVCR } from '@/lib/colors';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import ChartTableView from './chart-table-view';

export default function RankingChart() {
  const { processedData } = useDashboard();
  const [selectedKpi, setSelectedKpi] = useState<KpiKey>('premium_written');

  const sortedData = useMemo(() => {
    if (!processedData) return [];
    return [...processedData.byBusinessType].sort((a, b) => b.kpis[selectedKpi] - a.kpis[selectedKpi]);
  }, [processedData, selectedKpi]);
  
  const chartHeight = sortedData.length * 35 + 50;

  return (
    <>
      <CardHeader>
        <div className="flex justify-between items-start">
            <div>
                <CardTitle>业务分布排名</CardTitle>
                <CardDescription>展示各业务线在单个核心指标上的分布和排名</CardDescription>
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
                <div style={{ height: `${chartHeight}px` }}>
                <ResponsiveContainer width="100%" height="100%">
                    <BarChart layout="vertical" data={sortedData} margin={{ top: 5, right: 50, left: 10, bottom: 5 }}>
                    <XAxis type="number" hide />
                    <YAxis 
                        type="category" 
                        dataKey="businessType" 
                        width={120}
                        tick={{ fontSize: 12 }} 
                        axisLine={false} 
                        tickLine={false}
                    />
                    <Tooltip
                        cursor={{ fill: 'hsl(var(--muted))' }}
                        formatter={(value: number) => [formatKpiValue(value, selectedKpi), KPIS[selectedKpi].name]}
                    />
                    <Bar dataKey={`kpis.${selectedKpi}`} radius={[0, 4, 4, 0]}>
                        {sortedData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={getDynamicColorByVCR(entry.vcr)} />
                        ))}
                        <LabelList 
                            dataKey={`kpis.${selectedKpi}`}
                            position="right" 
                            offset={5}
                            className="fill-foreground"
                            fontSize={12}
                            formatter={(value: number) => formatKpiValue(value, selectedKpi, false)}
                        />
                    </Bar>
                    </BarChart>
                </ResponsiveContainer>
                </div>
            </TabsContent>
            <TabsContent value="table">
                <ChartTableView 
                    data={sortedData} 
                    columns={['businessType' as KpiKey, selectedKpi]}
                    defaultSortKey={selectedKpi}
                />
            </TabsContent>
        </Tabs>
      </CardContent>
    </>
  );
}
