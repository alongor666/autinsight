// src/components/dashboard/charts/contribution-chart.tsx
"use client";

import { useState, useMemo } from 'react';
import { Line, LineChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useDashboard } from '@/hooks/use-dashboard';
import { KPIS, DONUT_PARETO_KPI_IDS } from '@/lib/kpi-config';
import { safeDivide } from '@/lib/data';
import type { KpiKey } from '@/lib/types';
import { CustomTooltip } from './custom-tooltip';

export default function ContributionChart() {
  const { trendData } = useDashboard();
  const [kpi1, setKpi1] = useState<KpiKey>('premium_written');
  const [kpi2, setKpi2] = useState<KpiKey>('total_loss_amount');
  
  const chartData = useMemo(() => {
    return trendData?.map(d => {
      const pop1 = d.pop_kpis[kpi1];
      const ytd1 = d.ytd_kpis[kpi1];
      const pop2 = d.pop_kpis[kpi2];
      const ytd2 = d.ytd_kpis[kpi2];
      
      return {
        periodLabel: d.periodLabel.replace('年第', '-W'),
        kpi1Share: safeDivide(pop1, ytd1) * 100,
        kpi2Share: safeDivide(pop2, ytd2) * 100,
        ...d // For tooltip
      };
    }).filter(d => isFinite(d.kpi1Share) && isFinite(d.kpi2Share)) || [];
  }, [trendData, kpi1, kpi2]);

  const kpi1Def = KPIS[kpi1];
  const kpi2Def = KPIS[kpi2];

  return (
    <>
      <CardHeader>
        <div className="flex justify-between items-start">
            <div>
                <CardTitle>当周贡献度分析</CardTitle>
                <CardDescription>对比两个核心指标的“当周贡献度”变化趋势</CardDescription>
            </div>
            <div className="flex gap-2">
                <Select value={kpi1} onValueChange={(v) => setKpi1(v as KpiKey)}>
                    <SelectTrigger className="w-36">
                        <SelectValue placeholder="指标1" />
                    </SelectTrigger>
                    <SelectContent>
                        {DONUT_PARETO_KPI_IDS.map(id => <SelectItem key={id} value={id}>{KPIS[id].name}</SelectItem>)}
                    </SelectContent>
                </Select>
                <Select value={kpi2} onValueChange={(v) => setKpi2(v as KpiKey)}>
                    <SelectTrigger className="w-36">
                        <SelectValue placeholder="指标2" />
                    </SelectTrigger>
                    <SelectContent>
                        {DONUT_PARETO_KPI_IDS.map(id => <SelectItem key={id} value={id}>{KPIS[id].name}</SelectItem>)}
                    </SelectContent>
                </Select>
            </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="h-[400px]">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="periodLabel" tick={{ fontSize: 12 }} />
              <YAxis tickFormatter={(v) => `${v.toFixed(0)}%`} tick={{ fontSize: 12 }} />
              <Tooltip 
                content={
                    <CustomTooltip 
                        formatter={(value, name) => `${(value as number).toFixed(2)}%`}
                    />
                }
              />
              <Legend />
              <Line type="monotone" dataKey="kpi1Share" name={`${kpi1Def.name}贡献度`} stroke="hsl(var(--chart-1))" strokeWidth={2} />
              <Line type="monotone" dataKey="kpi2Share" name={`${kpi2Def.name}贡献度`} stroke="hsl(var(--chart-2))" strokeWidth={2} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </>
  );
}
