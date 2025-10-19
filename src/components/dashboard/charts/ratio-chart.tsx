
// src/components/dashboard/charts/ratio-chart.tsx
"use client";

import { useState, useMemo } from 'react';
import { PieChart, Pie, ResponsiveContainer, Tooltip, Cell, Sector } from 'recharts';
import { CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { useDashboard } from '@/hooks/use-dashboard';
import { KPIS } from '@/lib/kpi-config';
import { formatKpiValue, safeDivide } from '@/lib/data';
import type { KpiKey, ProcessedBusinessData } from '@/lib/types';
import { getDynamicColorByVCR, getDynamicColorForDonutLegend } from '@/lib/colors';
import { Info } from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import ChartTableView from './chart-table-view';


interface RatioChartProps {
    outerMetric: KpiKey | 'none';
    innerMetric: KpiKey | 'none';
}

const lightenHsl = (hslColor: string, amount: number): string => {
    if (!hslColor || !hslColor.startsWith('hsl')) return hslColor;
    const parts = hslColor.match(/hsl\((\d+),\s*(\d+)%,\s*(\d+)%\)/);
    if (!parts) return hslColor;
    const [_, h, s, l] = parts.map(Number);
    const newL = Math.min(100, l + amount);
    return `hsl(${h}, ${s}%, ${newL}%)`;
};

// Renders the highlighted sector shape
const renderActiveShape = (props: any) => {
    const { cx, cy, innerRadius, outerRadius, startAngle, endAngle, fill } = props;
    const brightenedFill = lightenHsl(fill, 10); // Lighten by 10%

    return (
        <g>
            <Sector
                cx={cx}
                cy={cy}
                innerRadius={innerRadius}
                outerRadius={outerRadius + 4} // Slightly increase radius for highlight
                startAngle={startAngle}
                endAngle={endAngle}
                fill={brightenedFill}
                stroke={'hsl(var(--primary))'}
                strokeWidth={2}
            />
        </g>
    );
};


// Custom tooltip to show data for both rings
const CustomTooltip = ({ active, payload, outerMetric, innerMetric }: any) => {
    if (active && payload && payload.length) {
        const data = payload[0].payload;
        const businessType = data.businessType;
        
        return (
            <div className="p-3 bg-background/90 border rounded-lg shadow-lg text-sm min-w-[250px] backdrop-blur-sm">
                <p className="font-bold mb-2 border-b pb-1">{businessType}</p>
                <div className="grid grid-cols-[auto,1fr] gap-x-2 space-y-1">
                    {outerMetric !== 'none' && (
                        <>
                            <span className="text-muted-foreground">{KPIS[outerMetric].name}:</span>
                            <span className="font-bold text-right">{formatKpiValue(data.kpis[outerMetric], outerMetric)}</span>
                        </>
                    )}
                    {innerMetric !== 'none' && (
                        <>
                            <span className="text-muted-foreground">{KPIS[innerMetric].name}:</span>
                            <span className="font-bold text-right">{formatKpiValue(data.kpis[innerMetric], innerMetric)}</span>
                        </>
                    )}
                </div>
            </div>
        );
    }
    return null;
};


const DonutChart = ({ 
    data, 
    outerMetric, 
    innerMetric,
    activeIndex,
    onPieEnter,
    onPieLeave,
 }: { 
    data: (ProcessedBusinessData & { color: string })[], 
    outerMetric: KpiKey | 'none', 
    innerMetric: KpiKey | 'none', 
    activeIndex: number | null,
    onPieEnter: (data: any, index: number) => void,
    onPieLeave: () => void,
 }) => (
    <ResponsiveContainer width="100%" height="100%">
        <PieChart>
            <Tooltip
                content={<CustomTooltip outerMetric={outerMetric} innerMetric={innerMetric} />}
                wrapperStyle={{ zIndex: 1000 }}
                isAnimationActive={false}
                allowEscapeViewBox={{ x: true, y: true }}
                position={{ y: 0 }}
            />
            {outerMetric !== 'none' && (
                <Pie 
                    data={data} 
                    dataKey={`kpis.${outerMetric}`} 
                    nameKey="businessType" 
                    cx="50%" 
                    cy="50%" 
                    outerRadius="90%" 
                    innerRadius="70%" 
                    paddingAngle={2} 
                    strokeWidth={0}
                    activeIndex={activeIndex ?? undefined}
                    activeShape={renderActiveShape}
                    onMouseEnter={onPieEnter}
                    onMouseLeave={onPieLeave}
                >
                    {data.map((entry) => <Cell key={entry.businessType} fill={entry.color} />)}
                </Pie>
            )}
            {innerMetric !== 'none' && (
                <Pie 
                    data={data} 
                    dataKey={`kpis.${innerMetric}`} 
                    nameKey="businessType" 
                    cx="50%" 
                    cy="50%" 
                    outerRadius={outerMetric === 'none' ? '90%' : '60%'} 
                    innerRadius={outerMetric === 'none' ? '70%' : '40%'} 
                    paddingAngle={2} 
                    strokeWidth={0}
                    activeIndex={activeIndex ?? undefined}
                    activeShape={renderActiveShape}
                    onMouseEnter={onPieEnter}
                    onMouseLeave={onPieLeave}
                >
                    {data.map((entry) => <Cell key={entry.businessType} fill={entry.color} />)}
                </Pie>
            )}
        </PieChart>
    </ResponsiveContainer>
);

const LegendTable = ({ data, outerMetric, innerMetric, totals, onHover, onLeave }: { data: (ProcessedBusinessData & { color: string })[], outerMetric: KpiKey | 'none', innerMetric: KpiKey | 'none', totals: { outer: number, inner: number }, onHover: (index: number) => void, onLeave: () => void }) => (
     <div className="text-sm overflow-y-auto max-h-[400px]">
        <div className="grid grid-cols-3 gap-y-1 font-semibold mb-2 sticky top-0 bg-background py-1 border-b">
            <div>业务类型</div>
            <div className="text-right">{outerMetric !== 'none' ? KPIS[outerMetric].name : ''}</div>
            <div className="text-right">{innerMetric !== 'none' ? KPIS[innerMetric].name : ''}</div>
        </div>
        {data.map((d, index) => {
            const outerPerc = outerMetric !== 'none' ? safeDivide(d.kpis[outerMetric] as number, totals.outer) * 100 : 0;
            const innerPerc = innerMetric !== 'none' ? safeDivide(d.kpis[innerMetric] as number, totals.inner) * 100 : 0;
            
            const colorClass = (outerMetric !== 'none' && innerMetric !== 'none') 
                ? getDynamicColorForDonutLegend(outerPerc, innerPerc, KPIS[outerMetric], KPIS[innerMetric]) 
                : 'text-muted-foreground';

            return (
                <div 
                    key={d.businessType} 
                    className="grid grid-cols-3 gap-x-2 items-center py-1.5 border-b border-border/50 last:border-b-0 rounded-md -mx-1 px-1"
                    onMouseEnter={() => onHover(index)}
                    onMouseLeave={onLeave}
                >
                    <div className="flex items-center gap-2 truncate">
                        <div className="w-2 h-2 rounded-full flex-shrink-0" style={{ backgroundColor: d.color }} />
                        <span className="truncate" title={d.businessType}>{d.businessType}</span>
                    </div>
                    <div className="text-right text-muted-foreground">{outerMetric !== 'none' ? `${outerPerc.toFixed(1)}%` : '-'}</div>
                    <div className={`text-right font-medium ${innerMetric !== 'none' ? colorClass : 'text-muted-foreground'}`}>{innerMetric !== 'none' ? `${innerPerc.toFixed(1)}%` : '-'}</div>
                </div>
            )
        })}
    </div>
);


export default function RatioChart({ outerMetric, innerMetric }: RatioChartProps) {
  const { processedData } = useDashboard();
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  
  const sortMetric = outerMetric !== 'none' ? outerMetric : (innerMetric !== 'none' ? innerMetric : null);

  const chartData = useMemo(() => {
    if (!processedData || !processedData.byBusinessType || !sortMetric) return [];
    
    return [...processedData.byBusinessType]
        .filter(d => (outerMetric !== 'none' && (d.kpis[outerMetric] as number) > 0) || (innerMetric !== 'none' && (d.kpis[innerMetric] as number) > 0))
        .map(d => ({ ...d, color: getDynamicColorByVCR(d.vcr) }))
        .sort((a, b) => (b.kpis[sortMetric as KpiKey] as number) - (a.kpis[sortMetric as KpiKey] as number));
  }, [processedData, outerMetric, innerMetric, sortMetric]);

  const totals = useMemo(() => {
    if (!chartData || chartData.length === 0) return { outer: 0, inner: 0 };
    return chartData.reduce((acc, d) => {
        if (outerMetric !== 'none') acc.outer += d.kpis[outerMetric] as number;
        if (innerMetric !== 'none') acc.inner += d.kpis[innerMetric] as number;
        return acc;
    }, { outer: 0, inner: 0 });
  }, [chartData, outerMetric, innerMetric]);

  const hasSelection = outerMetric !== 'none' || innerMetric !== 'none';
  
  const onPieEnter = (_: any, index: number) => {
    setActiveIndex(index);
  };

  const onPieLeave = () => {
      setActiveIndex(null);
  };
  
  const tableColumns = useMemo(() => {
      const metrics = new Set<KpiKey>();
      if (outerMetric !== 'none') metrics.add(outerMetric);
      if (innerMetric !== 'none') metrics.add(innerMetric);
      return ['businessType' as KpiKey, ...Array.from(metrics)];
  }, [outerMetric, innerMetric])

  return (
    <>
      <CardHeader>
            <div>
                <CardTitle>业务构成占比分析</CardTitle>
                <CardDescription>通过内外双环对比不同指标的业务构成，发现风险</CardDescription>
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
                {hasSelection ? (
                    <div className="h-[400px] grid grid-cols-2 gap-6 items-center">
                        <div className="h-full w-full">
                        <DonutChart 
                                data={chartData} 
                                outerMetric={outerMetric} 
                                innerMetric={innerMetric} 
                                activeIndex={activeIndex}
                                onPieEnter={onPieEnter}
                                onPieLeave={onPieLeave}
                            />
                        </div>
                        <LegendTable 
                            data={chartData} 
                            outerMetric={outerMetric} 
                            innerMetric={innerMetric} 
                            totals={totals}
                            onHover={onPieEnter}
                            onLeave={onPieLeave}
                        />
                    </div>
                ) : (
                    <div className="h-[400px] flex flex-col items-center justify-center text-center text-muted-foreground bg-muted/50 rounded-lg">
                        <Info className="w-12 h-12 mb-4 text-muted-foreground/50"/>
                        <p className="font-semibold text-lg text-card-foreground">请选择分析指标</p>
                        <p className="text-sm">请在图表右上角选择一个或两个指标来生成占比分析图。</p>
                    </div>
                )}
            </TabsContent>
            <TabsContent value="table">
                <ChartTableView 
                    data={chartData} 
                    columns={tableColumns}
                    defaultSortKey={sortMetric ?? 'premium_written'}
                />
            </TabsContent>
        </Tabs>
      </CardContent>
    </>
  );
}
