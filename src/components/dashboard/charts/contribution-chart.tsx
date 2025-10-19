// src/components/dashboard/charts/contribution-chart.tsx
"use client";

import { useMemo } from 'react';
import { Line, LineChart, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { useDashboard } from '@/hooks/use-dashboard';
import { KPIS } from '@/lib/kpi-config';
import { safeDivide } from '@/lib/data';
import type { KpiKey, ProcessedBusinessData } from '@/lib/types';
import { CustomTooltip } from './custom-tooltip';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import ChartTableView from './chart-table-view';

interface ContributionChartProps {
    kpi1: KpiKey;
    setKpi1: (kpi: KpiKey) => void;
    kpi2: KpiKey;
    setKpi2: (kpi: KpiKey) => void;
}

export default function ContributionChart({ kpi1, setKpi1, kpi2, setKpi2 }: ContributionChartProps) {
  const { trendData } = useDashboard();
  
  const chartData = useMemo(() => {
    return trendData?.map(d => {
      const pop1 = d.pop_kpis[kpi1] as number;
      const ytd1 = d.ytd_kpis[kpi1] as number;
      const pop2 = d.pop_kpis[kpi2] as number;
      const ytd2 = d.ytd_kpis[kpi2] as number;
      
      return {
        periodLabel: d.periodLabel.replace('年第', '-W'),
        kpi1Share: safeDivide(pop1, ytd1) * 100,
        kpi2Share: safeDivide(pop2, ytd2) * 100,
        businessType: d.periodLabel,
        vcr: d.vcr,
        kpis: {
            ...d.pop_kpis,
            'kpi1Share': safeDivide(pop1, ytd1) * 100,
            'kpi2Share': safeDivide(pop2, ytd2) * 100,
        },
      };
    }).filter(d => isFinite(d.kpi1Share) && isFinite(d.kpi2Share)) || [];
  }, [trendData, kpi1, kpi2]);

  const kpi1Def = KPIS[kpi1];
  const kpi2Def = KPIS[kpi2];

  const kpi1ShareId = 'kpi1Share' as KpiKey;
  const kpi2ShareId = 'kpi2Share' as KpiKey;

  KPIS[kpi1ShareId] = { id: kpi1ShareId, name: `${kpi1Def.name}贡献度`, unit: '%', type: 'ratio', positiveChangeIs: 'increase', description: '' };
  KPIS[kpi2ShareId] = { id: kpi2ShareId, name: `${kpi2Def.name}贡献度`, unit: '%', type: 'ratio', positiveChangeIs: kpi2Def.positiveChangeIs, description: '' };
  
  const tableData: Partial<ProcessedBusinessData>[] = chartData.map(d => ({
      businessType: d.businessType,
      kpis: d.kpis,
      vcr: d.vcr,
  }));

  return (
    <>
      <CardHeader>
        <div className="flex justify-between items-start">
            <div>
                <CardTitle>贡献度分析</CardTitle>
                <CardDescription>对比两个核心指标贡献度的变化趋势</CardDescription>
            </div>
            {/* Controls are now in parent */}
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
                    <LineChart data={chartData} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
                    <XAxis dataKey="periodLabel" tick={{ fontSize: 12 }} />
                    <YAxis tickFormatter={(v) => `${v.toFixed(0)}%`} tick={{ fontSize: 12 }} />
                    <Tooltip 
                        content={
                            <CustomTooltip 
                                formatter={(value) => `${(value as number).toFixed(2)}%`}
                            />
                        }
                    />
                    <Legend />
                    <Line type="monotone" dataKey="kpi1Share" name={`${kpi1Def.name}贡献度`} stroke="hsl(var(--chart-1))" strokeWidth={2} />
                    <Line type="monotone" dataKey="kpi2Share" name={`${kpi2Def.name}贡献度`} stroke="hsl(var(--chart-2))" strokeWidth={2} />
                    </LineChart>
                </ResponsiveContainer>
                </div>
            </TabsContent>
            <TabsContent value="table">
                <ChartTableView 
                    data={tableData}
                    columns={['businessType' as KpiKey, kpi1ShareId, kpi2ShareId]}
                    defaultSortKey={kpi1ShareId}
                />
            </TabsContent>
        </Tabs>
      </CardContent>
    </>
  );
}
