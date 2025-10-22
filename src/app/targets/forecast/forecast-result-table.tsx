// src/app/targets/forecast/forecast-result-table.tsx
"use client";

import React from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area';
import { KPIS } from '@/lib/kpi-config';

const FORECAST_COLUMNS = [
    'business_type', 'premium_written', 'policy_count', 'avg_premium_per_policy',
    'premium_earned', 'total_loss_amount', 'claim_count', 'avg_loss_per_case',
    'expense_amount', 'loss_ratio', 'expense_ratio', 'variable_cost_ratio',
    'marginal_contribution_ratio', 'marginal_contribution_amount'
];

export default function ForecastResultTable() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>经营预演结果</CardTitle>
        <CardDescription>基于您的假设，预测的经营结果将在此处实时更新</CardDescription>
      </CardHeader>
      <CardContent>
        <ScrollArea className="h-[600px] w-full border rounded-md">
            <Table>
                <TableHeader className="sticky top-0 bg-background">
                    <TableRow>
                        {FORECAST_COLUMNS.map(key => (
                            <TableHead key={key} className={key !== 'business_type' ? 'text-right' : 'font-semibold'}>
                                {key === 'business_type' ? '业务类型' : KPIS[key as keyof typeof KPIS]?.shortName || key}
                            </TableHead>
                        ))}
                    </TableRow>
                </TableHeader>
                <TableBody>
                    <TableRow>
                        <TableCell colSpan={FORECAST_COLUMNS.length} className="h-96 text-center text-muted-foreground">
                            请在左侧配置预演假设，以生成预测结果。
                        </TableCell>
                    </TableRow>
                </TableBody>
            </Table>
            <ScrollBar orientation="horizontal" />
        </ScrollArea>
      </CardContent>
    </Card>
  );
}
