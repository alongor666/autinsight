// src/components/dashboard/forecast/forecast-result-table.tsx
"use client";

import React, { useState, useMemo, useCallback } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area';
import { KPIS, FORECAST_COLUMNS } from '@/lib/kpi-config';
import type { ForecastResult, KpiKey, ProcessedBusinessData } from '@/lib/types';
import { getDynamicColorByVCR } from '@/lib/colors';
import { ArrowUpDown, Users, Copy, Check, BarChartHorizontal, Table2, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Bar, BarChart, ResponsiveContainer, XAxis, YAxis, Tooltip, LabelList, Cell } from 'recharts';
import { formatKpiValue as formatValueForDisplay } from '@/lib/data';

const TableView = ({ data, onCopy, hasError }: { data: ProcessedBusinessData[], onCopy: () => void, hasError: boolean }) => {
    const [sortConfig, setSortConfig] = useState<{ key: KpiKey | 'businessType'; direction: 'asc' | 'desc' }>({ key: 'premium_written', direction: 'desc' });

    const requestSort = (key: KpiKey | 'businessType') => {
        let direction: 'asc' | 'desc' = 'desc';
        if (sortConfig.key === key && sortConfig.direction === 'desc') {
          direction = 'asc';
        }
        setSortConfig({ key, direction });
    };

     const sortedData = useMemo(() => {
        if (!data) return [];
        return [...data].sort((a, b) => {
            let aValue, bValue;
            if (sortConfig.key === 'businessType') {
                aValue = a.businessType;
                bValue = b.businessType;
            } else {
                aValue = a.kpis[sortConfig.key as KpiKey] as number;
                bValue = b.kpis[sortConfig.key as KpiKey] as number;
            }
            if (aValue < bValue) return sortConfig.direction === 'asc' ? -1 : 1;
            if (aValue > bValue) return sortConfig.direction === 'asc' ? 1 : -1;
            return 0;
        });
    }, [data, sortConfig]);
    
    // **KEY FIX**: Add robust filtering to ensure no null/undefined keys enter the rendering logic.
    const headers = useMemo(() => {
        if (!FORECAST_COLUMNS || !Array.isArray(FORECAST_COLUMNS)) {
            return []; // Return empty array if upstream config is invalid
        }
        return FORECAST_COLUMNS.filter(Boolean) as (KpiKey | 'business_type')[];
    }, []);

    if (hasError) {
        return (
             <div className="flex flex-col items-center justify-center h-[60vh] text-center p-4">
                <AlertCircle className="w-12 h-12 text-destructive mb-4" />
                <h3 className="text-xl font-bold text-destructive">渲染错误</h3>
                <p className="text-muted-foreground">无法渲染预测表格，可能是由于配置错误。</p>
            </div>
        )
    }

    return (
        <div className="space-y-4">
            <div className="flex justify-between items-center">
                 <TabsList>
                    <TabsTrigger value="table"><Table2 className="mr-2 h-4 w-4"/> 数据表</TabsTrigger>
                    <TabsTrigger value="chart"><BarChartHorizontal className="mr-2 h-4 w-4"/> 条形图</TabsTrigger>
                </TabsList>
                <Button variant="outline" size="sm" onClick={onCopy}><Copy className="mr-2 h-4 w-4"/> 复制表格</Button>
            </div>
            <ScrollArea className="h-[60vh] w-full border rounded-md">
                <Table>
                    <TableHeader className="sticky top-0 bg-background z-20">
                        <TableRow>
                            {headers.map(key => (
                                <TableHead 
                                    key={key} 
                                    className={cn(
                                        'whitespace-nowrap',
                                        key !== 'businessType' ? 'text-right' : 'font-semibold text-center sticky left-0 z-30 bg-background',
                                    )}
                                    style={{minWidth: key === 'businessType' ? '200px' : '120px'}}
                                >
                                    <Button variant="ghost" onClick={() => requestSort(key)} className="w-full justify-center px-2 h-auto flex-col gap-0.5">
                                        <div className="flex items-center gap-1">
                                            <span>{key === 'businessType' ? '业务类型' : KPIS[key as KpiKey]?.name}</span>
                                            <ArrowUpDown className="h-3 w-3" />
                                        </div>
                                        <span className="text-xs text-muted-foreground font-normal">{key !== 'businessType' && `(${KPIS[key as KpiKey]?.unit})`}</span>
                                    </Button>
                                </TableHead>
                            ))}
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {sortedData.map((row: ProcessedBusinessData) => (
                            <TableRow key={row.businessType}>
                                {headers.map((key) => {
                                    const value = key === 'businessType' ? row.businessType : row.kpis[key as keyof typeof row.kpis];
                                    let colorStyle = {};
                                     if(key !== 'businessType' && KPIS[key as KpiKey]) {
                                        const kpi = KPIS[key as KpiKey];
                                        if (kpi.positiveChangeIs === 'decrease') {
                                             colorStyle = { color: getDynamicColorByVCR(row.vcr) };
                                        }
                                    }

                                    return (
                                        <TableCell
                                            key={key}
                                            style={colorStyle}
                                            className={cn(
                                                'whitespace-nowrap',
                                                key !== 'businessType' ? 'text-right' : `font-semibold text-center sticky left-0 z-10 bg-background`,
                                            )}
                                        >
                                            {key === 'businessType' ? String(value) : formatValueForDisplay(value as number, key as KpiKey)}
                                        </TableCell>
                                    );
                                })}
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
                <ScrollBar orientation="horizontal" />
            </ScrollArea>
        </div>
    )
}

const CustomBarLabel = (props: any) => {
    const { x, y, width, height, value } = props;
    if (width < 5) return null;

    return (
        <g>
            <text x={x - 10} y={y + height / 2} dy={5} fill="hsl(var(--muted-foreground))" textAnchor="end" className="text-xs font-semibold">
                {value}
            </text>
        </g>
    );
};


const BarChartView = ({ data, hasError }: { data: ProcessedBusinessData[], hasError: boolean }) => {
    const [selectedKpi, setSelectedKpi] = useState<KpiKey>('premium_written');
    const headers = useMemo(() => {
        if (!FORECAST_COLUMNS || !Array.isArray(FORECAST_COLUMNS)) {
            return []; // Return empty array if upstream config is invalid
        }
        return FORECAST_COLUMNS.filter(k => k && k !== 'business_type') as KpiKey[];
    }, []);

    const chartData = useMemo(() => {
        if (!data || data.length === 0) return [];
        
        const sorted = [...data].sort((a, b) => (b.kpis[selectedKpi] as number) - (a.kpis[selectedKpi] as number));
        
        if (sorted.length < 2) {
             return sorted.map(d => ({...d, displayValue: d.kpis[selectedKpi] as number }));
        }

        const maxValue = sorted[0].kpis[selectedKpi] as number;
        const secondMaxValue = sorted[1].kpis[selectedKpi] as number;
        
        const visualLimit = secondMaxValue > 0 ? secondMaxValue * 2.2 : maxValue;

        return sorted.map(d => {
            const originalValue = d.kpis[selectedKpi] as number;
            const displayValue = (maxValue > visualLimit && originalValue === maxValue) ? visualLimit : originalValue;
            return {
                ...d,
                displayValue,
            }
        });

    }, [data, selectedKpi]);

    const chartHeight = chartData.length * 45 + 30;

    if (hasError) {
       return (
             <div className="flex flex-col items-center justify-center h-[60vh] text-center p-4">
                <AlertCircle className="w-12 h-12 text-destructive mb-4" />
                <h3 className="text-xl font-bold text-destructive">渲染错误</h3>
                <p className="text-muted-foreground">无法渲染图表视图，可能是由于配置错误。</p>
            </div>
        )
    }

    return (
        <div className="space-y-4">
            <div className="flex justify-between items-center">
                <TabsList>
                    <TabsTrigger value="table"><Table2 className="mr-2 h-4 w-4"/> 数据表</TabsTrigger>
                    <TabsTrigger value="chart"><BarChartHorizontal className="mr-2 h-4 w-4"/> 条形图</TabsTrigger>
                </TabsList>
                <Select value={selectedKpi} onValueChange={(v) => setSelectedKpi(v as KpiKey)}>
                    <SelectTrigger className="w-48"><SelectValue placeholder="选择指标" /></SelectTrigger>
                    <SelectContent>{headers.map(id => <SelectItem key={id} value={id}>{KPIS[id].name}</SelectItem>)}</SelectContent>
                </Select>
            </div>
             <div style={{ height: `${chartHeight}px` }}>
                <ResponsiveContainer width="100%" height="100%">
                    <BarChart layout="vertical" data={chartData} margin={{ top: 5, right: 50, left: 120, bottom: 20 }} barCategoryGap="25%">
                        <XAxis type="number" hide />
                         <YAxis 
                            type="category" 
                            dataKey="businessType"
                            width={120}
                            tickLine={false}
                            axisLine={false}
                            tick={<CustomBarLabel />}
                        />
                        <Tooltip
                            cursor={{ fill: 'hsl(var(--muted))' }}
                            formatter={(value: number, name: string, props: any) => [formatValueForDisplay(props.payload.kpis[selectedKpi], selectedKpi), KPIS[selectedKpi].name]}
                        />
                        <Bar dataKey="displayValue" radius={[0, 4, 4, 0]}>
                            <LabelList 
                                dataKey={`kpis.${selectedKpi}`}
                                position="right" 
                                offset={5}
                                className="fill-foreground"
                                fontSize={12}
                                formatter={(value: number) => formatValueForDisplay(value, selectedKpi)}
                            />
                            {chartData.map((entry, index) => (
                                <Cell key={`cell-${index}`} fill={getDynamicColorByVCR(entry.vcr)} />
                            ))}
                        </Bar>
                    </BarChart>
                </ResponsiveContainer>
            </div>
        </div>
    )
}

interface ForecastResultTableProps {
    result: ForecastResult | null;
}


export default function ForecastResultTable({ result }: ForecastResultTableProps) {
    const { toast } = useToast();
    const [isCopied, setIsCopied] = useState(false);
    
    // Add a check to see if the FORECAST_COLUMNS configuration is valid
    const configError = !FORECAST_COLUMNS || !Array.isArray(FORECAST_COLUMNS);

    const handleCopyToClipboard = useCallback(() => {
        if (!result || configError) return;
        const headers = FORECAST_COLUMNS.filter(Boolean).map(key => key === 'businessType' ? '业务类型' : KPIS[key as KpiKey]?.name).join('\t');
        const rows = result.byBusinessType.map(row => {
            return FORECAST_COLUMNS.filter(Boolean).map(key => {
                 const value = key === 'businessType' ? row.businessType : row.kpis[key as KpiKey];
                 if (typeof value === 'number') {
                     const kpi = KPIS[key as KpiKey];
                     if (kpi && kpi.unit === '%') return value.toFixed(2);
                     return Math.round(value);
                 }
                 return value;
            }).join('\t');
        }).join('\n');
        
        navigator.clipboard.writeText(`${headers}\n${rows}`).then(() => {
            setIsCopied(true);
            toast({ title: "已复制到剪贴板" });
            setTimeout(() => setIsCopied(false), 2000);
        }).catch(err => {
            console.error('Failed to copy text: ', err);
            toast({ variant: 'destructive', title: "复制失败", description: "无法将数据写入剪贴板。" });
        });
    }, [result, toast, configError]);

    if (!result) {
        return (
             <Card>
                <CardHeader>
                    <CardTitle className="flex items-center">
                        <Users className="mr-2 h-5 w-5 text-primary"/>
                        各业务类型指标预测
                    </CardTitle>
                </CardHeader>
                <CardContent className="h-[60vh] flex items-center justify-center">
                    <p className="text-muted-foreground">正在等待预测结果...</p>
                </CardContent>
            </Card>
        )
    }

    return (
        <Card>
            <CardHeader>
                <CardTitle className="flex items-center">
                    <Users className="mr-2 h-5 w-5 text-primary"/>
                    各业务类型指标预测
                </CardTitle>
                <CardDescription>各业务线在设定假设下的详细预测数据。</CardDescription>
            </CardHeader>
            <CardContent>
                <Tabs defaultValue="table" className="w-full">
                     <TabsContent value="table" className="mt-0">
                        <TableView data={result.byBusinessType} onCopy={handleCopyToClipboard} hasError={configError} />
                    </TabsContent>
                    <TabsContent value="chart" className="mt-0">
                        <BarChartView data={result.byBusinessType} hasError={configError}/>
                    </TabsContent>
                </Tabs>
            </CardContent>
        </Card>
    );
}
