// src/components/dashboard/forecast/forecast-result-table.tsx
"use client";

import React, { useState, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area';
import { KPIS } from '@/lib/kpi-config';
import { formatKpiValue } from '@/lib/data';
import type { ForecastResult, KpiKey, ProcessedBusinessData } from '@/lib/types';
import { getDynamicColorByVCR, getDynamicColorByPremiumProgress } from '@/lib/colors';
import { ArrowUpDown, Users } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

const FORECAST_COLUMNS: (KpiKey | 'business_type')[] = [
    'business_type', 'initial_premium_achievement_rate_ytd', 'marginal_contribution_ratio', 'loss_ratio', 
    'expense_ratio', 'premium_written', 'marginal_contribution_amount', 'expense_amount_display', 'total_loss_amount'
];

interface ForecastResultTableProps {
    result: ForecastResult | null;
}

export default function ForecastResultTable({ result }: ForecastResultTableProps) {
    const [sortConfig, setSortConfig] = useState<{ key: KpiKey | 'businessType'; direction: 'asc' | 'desc' }>({ key: 'premium_written', direction: 'desc' });

    const requestSort = (key: KpiKey | 'businessType') => {
        let direction: 'asc' | 'desc' = 'desc';
        if (sortConfig.key === key && sortConfig.direction === 'desc') {
          direction = 'asc';
        }
        setSortConfig({ key, direction });
    };

    const sortedData = useMemo(() => {
        if (!result) return [];
        
        const dataToSort = [...result.byBusinessType];

        return dataToSort.sort((a, b) => {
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

    }, [result, sortConfig]);

    const renderTableBody = () => {
        if (!result) {
            return (
                <TableRow>
                    <TableCell colSpan={FORECAST_COLUMNS.length} className="h-96 text-center text-muted-foreground">
                        请在配置页面完成预演假设，以生成预测结果。
                    </TableCell>
                </TableRow>
            );
        }

        return sortedData.map((row: ProcessedBusinessData) => (
            <TableRow key={row.businessType}>
                {FORECAST_COLUMNS.map((key) => {
                    if (key !== 'business_type' && !KPIS[key]) return null;
                    
                    const kpiDef = (key !== 'business_type') ? KPIS[key as KpiKey] : null;
                    let colorStyle = {};
                    if(kpiDef) {
                        if (['loss_ratio', 'expense_ratio', 'variable_cost_ratio'].includes(key)) {
                             colorStyle = { color: getDynamicColorByVCR(row.vcr) };
                        } else if (key === 'initial_premium_achievement_rate_ytd') {
                            const value = row.kpis[key] as number;
                            colorStyle = { color: getDynamicColorByPremiumProgress(value) };
                        } else if (key === 'marginal_contribution_ratio') {
                             const value = row.kpis[key] as number;
                            colorStyle = { color: getDynamicColorByVCR(100 - value) };
                        }
                    }
                    
                    const value = key === 'business_type' ? row.businessType : row.kpis[key as keyof typeof row.kpis];

                    return (
                        <TableCell
                            key={key}
                            style={colorStyle}
                            className={cn(
                                key !== 'business_type' ? 'text-right' : `font-semibold pl-4`,
                                key === 'business_type' && 'sticky left-0 z-10 bg-background',
                                key === 'expense_amount_display' && 'hidden'
                            )}
                        >
                            {key === 'business_type' ? String(value) : formatKpiValue(value as number, key as KpiKey)}
                        </TableCell>
                    );
                })}
            </TableRow>
        ));
    };

    const visibleColumns = FORECAST_COLUMNS.filter(key => key !== 'expense_amount_raw');

    return (
        <Card>
            <CardHeader>
                <CardTitle className="flex items-center">
                    <Users className="mr-2 h-5 w-5 text-primary"/>
                    “分业务线”指标预测明细
                </CardTitle>
                <CardDescription>各业务线在设定假设下的详细预测数据，可点击列头进行排序</CardDescription>
            </CardHeader>
            <CardContent>
                <ScrollArea className="h-[60vh] w-full border rounded-md">
                    <Table>
                        <TableHeader className="sticky top-0 bg-background z-20">
                            <TableRow>
                                {visibleColumns.map(key => (
                                    <TableHead key={key} className={cn(key !== 'business_type' ? 'text-right' : 'font-semibold', key === 'business_type' && 'sticky left-0 z-30 bg-background')}>
                                        <Button variant="ghost" onClick={() => requestSort(key as KpiKey | 'businessType')} className="px-2">
                                            {key === 'business_type' ? '业务类型' : (KPIS[key as keyof typeof KPIS]?.shortName || KPIS[key as keyof typeof KPIS]?.name)}
                                            <ArrowUpDown className="ml-2 h-3 w-3" />
                                        </Button>
                                    </TableHead>
                                ))}
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {renderTableBody()}
                        </TableBody>
                    </Table>
                    <ScrollBar orientation="horizontal" />
                </ScrollArea>
            </CardContent>
        </Card>
    );
}
