// src/components/dashboard/charts/bubble-chart.tsx
"use client";

import { useState, useMemo } from 'react';
import { ScatterChart, Scatter, ResponsiveContainer, Tooltip, XAxis, YAxis, ZAxis, Cell } from 'recharts';
import { CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useDashboard } from '@/hooks/use-dashboard';
import { KPIS, CHARTABLE_KPI_IDS } from '@/lib/kpi-config';
import { formatKpiValue } from '@/lib/data';
import type { KpiKey, ProcessedBusinessData } from '@/lib/types';
import { getDynamicColorByVCR } from '@/lib/colors';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import ChartTableView from './chart-table-view';

const CustomTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
        const data = payload[0].payload;
        const { xKpi, yKpi, zKpi } = data.kpiKeys;
        return (
            <div className="p-3 bg-background/90 border rounded-lg shadow-lg text-sm min-w-[250px] backdrop-blur-sm">
                <p className="font-bold mb-2 border-b pb-1">{data.businessType}</p>
                <div className="grid grid-cols-[auto,1fr] gap-x-2">
                    <span className="text-muted-foreground">{KPIS[xKpi].name} (X):</span><span className="font-bold text-right">{formatKpiValue(data.x, xKpi)}</span>
                    <span className="text-muted-foreground">{KPIS[yKpi].name} (Y):</span><span className="font-bold text-right">{formatKpiValue(data.y, yKpi)}</span>
                    <span className="text-muted-foreground">{KPIS[zKpi].name} (大小):</span><span className="font-bold text-right">{formatKpiValue(data.z, zKpi)}</span>
                    <span className="text-muted-foreground">{KPIS['variable_cost_ratio'].name}:</span><span className="font-bold text-right">{formatKpiValue(data.vcr, 'variable_cost_ratio')}</span>
                </div>
            </div>
        );
    }
    return null;
};

export default function BubbleChart() {
  const { processedData } = useDashboard();
  const [xMetric, setXMetric] = useState<KpiKey>('premium_written');
  const [yMetric, setYMetric] = useState<KpiKey>('loss_ratio');
  const [zMetric, setZMetric] = useState<KpiKey>('marginal_contribution_amount');

  const chartData = useMemo(() => {
    if (!processedData) return [];
    return processedData.byBusinessType.map(d => ({
        businessType: d.businessType,
        x: d.kpis[xMetric],
        y: d.kpis[yMetric],
        z: Math.max(d.kpis[zMetric], 0), // Size cannot be negative
        vcr: d.vcr,
        kpis: d.kpis, // Pass all kpis for table view
        kpiKeys: { xKpi: xMetric, yKpi: yMetric, zKpi: zMetric }
    }));
  }, [processedData, xMetric, yMetric, zMetric]);

  const tableColumns = useMemo(() => {
    const activeMetrics = new Set(['businessType', xMetric, yMetric, zMetric, 'variable_cost_ratio']);
    return Array.from(activeMetrics) as KpiKey[];
  }, [xMetric, yMetric, zMetric]);

  return (
    <>
      <CardHeader>
        <div className="flex justify-between items-start">
            <div>
                <CardTitle>多维气泡图</CardTitle>
                <CardDescription>在二维平面上，通过气泡位置和大小比较三个指标</CardDescription>
            </div>
            <div className="flex gap-2">
                <Select value={xMetric} onValueChange={(v) => setXMetric(v as KpiKey)}>
                    <SelectTrigger className="w-32"><SelectValue placeholder="X轴" /></SelectTrigger>
                    <SelectContent>{CHARTABLE_KPI_IDS.map(id => <SelectItem key={id} value={id}>X: {KPIS[id].shortName || KPIS[id].name}</SelectItem>)}</SelectContent>
                </Select>
                <Select value={yMetric} onValueChange={(v) => setYMetric(v as KpiKey)}>
                    <SelectTrigger className="w-32"><SelectValue placeholder="Y轴" /></SelectTrigger>
                    <SelectContent>{CHARTABLE_KPI_IDS.map(id => <SelectItem key={id} value={id}>Y: {KPIS[id].shortName || KPIS[id].name}</SelectItem>)}</SelectContent>
                </Select>
                 <Select value={zMetric} onValueChange={(v) => setZMetric(v as KpiKey)}>
                    <SelectTrigger className="w-32"><SelectValue placeholder="大小" /></SelectTrigger>
                    <SelectContent>{CHARTABLE_KPI_IDS.map(id => <SelectItem key={id} value={id}>大小: {KPIS[id].shortName || KPIS[id].name}</SelectItem>)}</SelectContent>
                </Select>
            </div>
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
                    <ScatterChart margin={{ top: 20, right: 20, bottom: 20, left: 20 }}>
                    <XAxis 
                        type="number" 
                        dataKey="x" 
                        name={KPIS[xMetric].name} 
                        tickFormatter={(v) => formatKpiValue(v, xMetric, true)} 
                        tick={{ fontSize: 12 }} 
                        domain={['dataMin', 'dataMax']}
                    />
                    <YAxis 
                        type="number" 
                        dataKey="y" 
                        name={KPIS[yMetric].name} 
                        tickFormatter={(v) => formatKpiValue(v, yMetric, true)} 
                        tick={{ fontSize: 12 }}
                        domain={['dataMin', 'dataMax']}
                    />
                    <ZAxis type="number" dataKey="z" name={KPIS[zMetric].name} range={[100, 1000]} />
                    <Tooltip cursor={{ strokeDasharray: '3 3' }} content={<CustomTooltip />} />
                    <Scatter data={chartData}>
                        {chartData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={getDynamicColorByVCR(entry.vcr)} />
                        ))}
                    </Scatter>
                    </ScatterChart>
                </ResponsiveContainer>
                </div>
            </TabsContent>
            <TabsContent value="table">
                <ChartTableView 
                    data={chartData.map(d => ({ businessType: d.businessType, kpis: d.kpis, vcr: d.vcr }))} 
                    columns={tableColumns} 
                    defaultSortKey={xMetric}
                />
            </TabsContent>
        </Tabs>
      </CardContent>
    </>
  );
}
