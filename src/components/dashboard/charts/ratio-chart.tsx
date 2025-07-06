// src/components/dashboard/charts/ratio-chart.tsx
"use client";

import { useState, useMemo } from 'react';
import { PieChart, Pie, ResponsiveContainer, Tooltip, Cell, Legend } from 'recharts';
import { CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useDashboard } from '@/hooks/use-dashboard';
import { KPIS, DONUT_PARETO_KPI_IDS } from '@/lib/kpi-config';
import { formatKpiValue, safeDivide } from '@/lib/data';
import type { KpiKey } from '@/lib/types';
import { getDynamicColorByVCR, getDynamicColorForDonutLegend } from '@/lib/colors';

export default function RatioChart() {
  const { processedData } = useDashboard();
  const [outerMetric, setOuterMetric] = useState<KpiKey>('premium_written');
  const [innerMetric, setInnerMetric] = useState<KpiKey>('total_loss_amount');

  const chartData = useMemo(() => {
    if (!processedData) return [];
    return processedData.byBusinessType
        .filter(d => d.kpis[outerMetric] > 0 || d.kpis[innerMetric] > 0)
        .sort((a, b) => b.kpis[outerMetric] - a.kpis[outerMetric]);
  }, [processedData, outerMetric, innerMetric]);

  const totals = useMemo(() => {
    return chartData.reduce((acc, d) => {
        acc.outer += d.kpis[outerMetric];
        acc.inner += d.kpis[innerMetric];
        return acc;
    }, { outer: 0, inner: 0 });
  }, [chartData, outerMetric, innerMetric]);

  const outerKpi = KPIS[outerMetric];
  const innerKpi = KPIS[innerMetric];

  return (
    <>
      <CardHeader>
        <div className="flex justify-between items-start">
            <div>
                <CardTitle>业务构成占比分析</CardTitle>
                <CardDescription>通过内外双环对比不同指标的业务构成</CardDescription>
            </div>
            <div className="flex gap-2">
                <Select value={outerMetric} onValueChange={(v) => setOuterMetric(v as KpiKey)}>
                    <SelectTrigger className="w-36">
                        <SelectValue placeholder="外环指标" />
                    </SelectTrigger>
                    <SelectContent>
                        {DONUT_PARETO_KPI_IDS.map(id => <SelectItem key={id} value={id}>{KPIS[id].name}</SelectItem>)}
                    </SelectContent>
                </Select>
                <Select value={innerMetric} onValueChange={(v) => setInnerMetric(v as KpiKey)}>
                    <SelectTrigger className="w-36">
                        <SelectValue placeholder="内环指标" />
                    </SelectTrigger>
                    <SelectContent>
                        {DONUT_PARETO_KPI_IDS.map(id => <SelectItem key={id} value={id}>{KPIS[id].name}</SelectItem>)}
                    </SelectContent>
                </Select>
            </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="h-[400px] grid grid-cols-2 gap-4 items-center">
            <div className="h-full w-full">
                <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                    <Tooltip formatter={(value, name, props) => `${formatKpiValue(value as number, props.dataKey as KpiKey)} (${(safeDivide(value as number, props.dataKey === outerMetric ? totals.outer : totals.inner) * 100).toFixed(1)}%)`} />
                    <Pie data={chartData} dataKey={`kpis.${outerMetric}`} nameKey="businessType" cx="50%" cy="50%" outerRadius={100} innerRadius={80} paddingAngle={2}>
                        {chartData.map(entry => <Cell key={entry.businessType} fill={getDynamicColorByVCR(entry.vcr)} />)}
                    </Pie>
                    <Pie data={chartData} dataKey={`kpis.${innerMetric}`} nameKey="businessType" cx="50%" cy="50%" outerRadius={70} innerRadius={50} paddingAngle={2}>
                        {chartData.map(entry => <Cell key={entry.businessType} fill={getDynamicColorByVCR(entry.vcr)} />)}
                    </Pie>
                    </PieChart>
                </ResponsiveContainer>
            </div>
            <div className="text-sm overflow-y-auto max-h-[400px]">
                <div className="grid grid-cols-3 gap-y-1 font-semibold mb-2 sticky top-0 bg-background py-1">
                    <div>业务类型</div>
                    <div className="text-right">{outerKpi.name}</div>
                    <div className="text-right">{innerKpi.name}</div>
                </div>
                {chartData.map(d => {
                    const outerPerc = safeDivide(d.kpis[outerMetric], totals.outer) * 100;
                    const innerPerc = safeDivide(d.kpis[innerMetric], totals.inner) * 100;
                    const colorClass = getDynamicColorForDonutLegend(outerPerc, innerPerc, outerKpi, innerKpi);
                    return (
                        <div key={d.businessType} className="grid grid-cols-3 gap-y-1 items-center py-1 border-b border-border/50">
                            <div className="flex items-center gap-2 truncate">
                                <div className="w-2 h-2 rounded-full flex-shrink-0" style={{ backgroundColor: getDynamicColorByVCR(d.vcr) }} />
                                <span className="truncate" title={d.businessType}>{d.businessType}</span>
                            </div>
                            <div className="text-right text-muted-foreground">{outerPerc.toFixed(1)}%</div>
                            <div className={`text-right ${colorClass}`}>{innerPerc.toFixed(1)}%</div>
                        </div>
                    )
                })}
            </div>
        </div>
      </CardContent>
    </>
  );
}
