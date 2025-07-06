// src/components/dashboard/charts/pareto-chart.tsx
"use client";

import { useState, useMemo } from 'react';
import { ComposedChart, Bar, Line, ResponsiveContainer, Tooltip, XAxis, YAxis, CartesianGrid, Legend, Cell } from 'recharts';
import { CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useDashboard } from '@/hooks/use-dashboard';
import { KPIS, DONUT_PARETO_KPI_IDS } from '@/lib/kpi-config';
import { formatKpiValue, safeDivide } from '@/lib/data';
import type { KpiKey } from '@/lib/types';
import { getDynamicColorByVCR } from '@/lib/colors';

const CustomTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
        const data = payload[0].payload;
        return (
            <div className="p-3 bg-background/90 border rounded-lg shadow-lg text-sm min-w-[250px] backdrop-blur-sm">
                <p className="font-bold mb-2 border-b pb-1">{data.businessType}</p>
                 <div className="grid grid-cols-[auto,1fr] gap-x-2">
                    <span className="text-muted-foreground">{payload[0].name}:</span><span className="font-bold text-right">{formatKpiValue(data.value, data.kpiId)}</span>
                    <span className="text-muted-foreground">{payload[1].name}:</span><span className="font-bold text-right">{data.cumulativePercentage.toFixed(1)}%</span>
                </div>
            </div>
        );
    }
    return null;
};

export default function ParetoChart() {
  const { processedData } = useDashboard();
  const [selectedKpi, setSelectedKpi] = useState<KpiKey>('premium_written');

  const paretoData = useMemo(() => {
    if (!processedData) return [];
    
    const sorted = [...processedData.byBusinessType]
        .map(d => ({ businessType: d.businessType, value: d.kpis[selectedKpi], vcr: d.vcr }))
        .sort((a, b) => b.value - a.value);

    const total = sorted.reduce((sum, item) => sum + item.value, 0);
    if (total === 0) return [];
    
    let cumulative = 0;
    return sorted.map(item => {
        cumulative += item.value;
        return {
            ...item,
            kpiId: selectedKpi,
            cumulativePercentage: safeDivide(cumulative, total) * 100,
        };
    });
  }, [processedData, selectedKpi]);

  const kpi = KPIS[selectedKpi];

  return (
    <>
      <CardHeader>
        <div className="flex justify-between items-start">
            <div>
                <CardTitle>帕累托分析 (80/20法则)</CardTitle>
                <CardDescription>识别贡献了绝大部分结果的关键业务线</CardDescription>
            </div>
            <Select value={selectedKpi} onValueChange={(v) => setSelectedKpi(v as KpiKey)}>
                <SelectTrigger className="w-48">
                    <SelectValue placeholder="选择指标" />
                </SelectTrigger>
                <SelectContent>
                    {DONUT_PARETO_KPI_IDS.map(id => <SelectItem key={id} value={id}>{KPIS[id].name}</SelectItem>)}
                </SelectContent>
            </Select>
        </div>
      </CardHeader>
      <CardContent>
        <div className="h-[400px]">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={paretoData} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="businessType" tick={{ fontSize: 12 }} angle={-20} textAnchor="end" height={60} />
                <YAxis yAxisId="left" orientation="left" stroke="hsl(var(--primary))" tickFormatter={v => formatKpiValue(v, selectedKpi, true)} />
                <YAxis yAxisId="right" orientation="right" stroke="hsl(var(--chart-2))" tickFormatter={v => `${v}%`} />
                <Tooltip content={<CustomTooltip />} />
                <Legend />
                <Bar yAxisId="left" dataKey="value" name={kpi.name} barSize={20}>
                    {paretoData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={getDynamicColorByVCR(entry.vcr)} />
                    ))}
                </Bar>
                <Line yAxisId="right" type="monotone" dataKey="cumulativePercentage" name="累计占比" stroke="hsl(var(--chart-2))" strokeWidth={2} dot={false} />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </>
  );
}
