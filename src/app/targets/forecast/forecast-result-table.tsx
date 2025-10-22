// src/app/targets/forecast/forecast-result-table.tsx
"use client";

import React, { useState, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area';
import { KPIS } from '@/lib/kpi-config';
import { formatKpiValue } from '@/lib/data';
import type { ForecastResult, KpiKey, ProcessedBusinessData } from '@/lib/types';
import { getDynamicColorByVCR, getDynamicColorByPremiumProgress } from '@/lib/colors';
import { ArrowUpDown } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

const FORECAST_COLUMNS: KpiKey[] = [
    'business_type' as KpiKey, 'initial_premium_achievement_rate_ytd', 'marginal_contribution_ratio', 'expense_ratio', 
    'loss_ratio', 'premium_written', 'marginal_contribution_amount', 'expense_amount', 'total_loss_amount'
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
        const allRows = [
            { businessType: "车险整体", ...result.summary.kpis, isSummary: true },
            ...result.byBusinessType.map(bt => ({ businessType: bt.businessType, ...bt.kpis, isSummary: false }))
        ];

        return allRows.sort((a, b) => {
            let aValue, bValue;
            if (sortConfig.key === 'businessType') {
                if (a.isSummary) return -1;
                if (b.isSummary) return 1;
                aValue = a.businessType;
                bValue = b.businessType;
            } else {
                aValue = a[sortConfig.key as KpiKey] as number;
                bValue = b[sortConfig.key as KpiKey] as number;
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

        return sortedData.map((row: any) => (
            <TableRow key={row.businessType} className={row.isSummary ? 'bg-secondary font-bold sticky top-[49px] z-20' : ''}>
                {FORECAST_COLUMNS.map((key) => {
                    if (!key || (key !== 'businessType' && !KPIS[key])) return null;
                    
                    const kpiDef = (key !== 'businessType') && KPIS[key as KpiKey];
                    let colorStyle = {};
                    if(kpiDef) {
                        if (['loss_ratio', 'expense_ratio', 'variable_cost_ratio'].includes(key)) {
                             colorStyle = { color: getDynamicColorByVCR(row.variable_cost_ratio) };
                        } else if (key === 'initial_premium_achievement_rate_ytd') {
                            colorStyle = { color: getDynamicColorByPremiumProgress(row[key]) };
                        } else if (key === 'marginal_contribution_ratio') {
                            colorStyle = { color: getDynamicColorByVCR(100 - row[key]) };
                        }
                    }
                    
                    const value = row[key as keyof typeof row];

                    return (
                        <TableCell
                            key={key}
                            style={colorStyle}
                            className={cn(
                                key !== 'businessType' ? 'text-right' : `font-semibold pl-4`,
                                key === 'business_type' && 'sticky left-0 z-10',
                                row.isSummary ? (key === 'business_type' ? 'bg-secondary' : 'bg-secondary/95') : 'bg-background'
                            )}
                        >
                            {key === 'businessType' ? value : formatKpiValue(value as number, key as KpiKey)}
                        </TableCell>
                    );
                })}
            </TableRow>
        ));
    };

    return (
        <Card>
            <CardHeader>
                <CardTitle>经营预演结果报告</CardTitle>
                <CardDescription>基于您的假设，生成的截至 {result?.summary?.periodId ? format(new Date(result.summary.periodId.replace('FORECAST-', '')), 'yyyy年MM月dd日') : ''} 的经营结果预测</CardDescription>
            </CardHeader>
            <CardContent>
                <ScrollArea className="h-[70vh] w-full border rounded-md">
                    <Table>
                        <TableHeader className="sticky top-0 bg-background z-30">
                            <TableRow>
                                {FORECAST_COLUMNS.map(key => (
                                    <TableHead key={key} className={cn(key !== 'businessType' ? 'text-right' : 'font-semibold', key === 'business_type' && 'sticky left-0 z-40 bg-background')}>
                                        <Button variant="ghost" onClick={() => requestSort(key)} className="px-2">
                                            {key === 'business_type' ? '业务类型' : KPIS[key as keyof typeof KPIS]?.shortName || key}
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
