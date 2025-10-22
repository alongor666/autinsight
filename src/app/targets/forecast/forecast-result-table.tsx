// src/app/targets/forecast/forecast-result-table.tsx
"use client";

import React from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area';
import { KPIS } from '@/lib/kpi-config';
import { formatKpiValue } from '@/lib/data';
import type { ForecastResult, KpiKey } from '@/lib/types';
import { getDynamicColorByVCR } from '@/lib/colors';

const FORECAST_COLUMNS: KpiKey[] = [
    'business_type' as KpiKey, 'premium_written', 'policy_count', 'avg_premium_per_policy',
    'premium_earned', 'total_loss_amount', 'claim_count', 'avg_loss_per_case',
    'expense_amount', 'loss_ratio', 'expense_ratio', 'variable_cost_ratio',
    'marginal_contribution_ratio', 'marginal_contribution_amount'
];

interface ForecastResultTableProps {
    result: ForecastResult;
}

export default function ForecastResultTable({ result }: ForecastResultTableProps) {
    const renderTableBody = () => {
        if (!result) {
            return (
                <TableRow>
                    <TableCell colSpan={FORECAST_COLUMNS.length} className="h-96 text-center text-muted-foreground">
                        请在左侧配置预演假设，以生成预测结果。
                    </TableCell>
                </TableRow>
            );
        }

        const allRows = [
            { businessType: "车险整体", kpis: result.summary.kpis, vcr: result.summary.kpis.variable_cost_ratio, isSummary: true },
            ...result.byBusinessType
        ];

        return allRows.map((row) => (
            <TableRow key={row.businessType} className={row.isSummary ? 'bg-secondary font-bold' : ''}>
                {FORECAST_COLUMNS.map((key) => {
                    if (!key || (key !== 'business_type' && !KPIS[key])) return null;
                    
                    const kpiDef = (key !== 'business_type') && KPIS[key as KpiKey];
                    const isRatio = kpiDef && kpiDef.type === 'ratio';
                    const colorStyle = isRatio ? { color: getDynamicColorByVCR(row.vcr) } : {};
                    
                    const value = key === 'business_type' ? row.businessType : row.kpis[key as KpiKey];

                    return (
                        <TableCell
                            key={key}
                            style={colorStyle}
                            className={key !== 'business_type' ? 'text-right' : `font-semibold ${row.isSummary ? '' : 'pl-4'}`}
                        >
                            {key === 'business_type' ? value : formatKpiValue(value as number, key as KpiKey)}
                        </TableCell>
                    );
                })}
            </TableRow>
        ));
    };

    return (
        <Card>
            <CardHeader>
                <CardTitle>经营预演结果</CardTitle>
                <CardDescription>基于您的假设，预测的经营结果将在此处实时更新</CardDescription>
            </CardHeader>
            <CardContent>
                <ScrollArea className="h-[600px] w-full border rounded-md">
                    <Table>
                        <TableHeader className="sticky top-0 bg-background z-10">
                            <TableRow>
                                {FORECAST_COLUMNS.map(key => (
                                    <TableHead key={key} className={key !== 'business_type' ? 'text-right' : 'font-semibold'}>
                                        {key === 'business_type' ? '业务类型' : KPIS[key as keyof typeof KPIS]?.shortName || key}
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
