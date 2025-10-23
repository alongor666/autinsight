// src/components/dashboard/data-table.tsx
"use client";

import { useState, useMemo } from 'react';
import { useDashboard } from '@/hooks/use-dashboard';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area';
import { ArrowUpDown } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { formatKpiValue } from '@/lib/data';
import { KPIS, KPI_GRID_LAYOUT } from '@/lib/kpi-config';
import type { KpiKey, ProcessedBusinessData } from '@/lib/types';
import { getDynamicColorByVCR } from '@/lib/colors';

export default function DataTable() {
  const { processedData } = useDashboard();
  const [sortConfig, setSortConfig] = useState<{ key: KpiKey | 'businessType'; direction: 'asc' | 'desc' }>({ key: 'premium_written', direction: 'desc' });

  const sortedData = useMemo(() => {
    if (!processedData) return [];
    
    const dataToSort = [...processedData.byBusinessType];
    
    dataToSort.sort((a, b) => {
        let aValue, bValue;
        if (sortConfig.key === 'businessType') {
            aValue = a.businessType;
            bValue = b.businessType;
        } else {
            aValue = a.kpis[sortConfig.key as KpiKey];
            bValue = b.kpis[sortConfig.key as KpiKey];
        }

        if (aValue < bValue) return sortConfig.direction === 'asc' ? -1 : 1;
        if (aValue > bValue) return sortConfig.direction === 'asc' ? 1 : -1;
        return 0;
    });

    return dataToSort;
  }, [processedData, sortConfig]);

  const requestSort = (key: KpiKey | 'businessType') => {
    let direction: 'asc' | 'desc' = 'desc';
    if (sortConfig.key === key && sortConfig.direction === 'desc') {
      direction = 'asc';
    }
    setSortConfig({ key, direction });
  };
  
  // Use a Set to guarantee uniqueness of keys, preventing React errors.
  const headers = useMemo(() => {
    const headerSet = new Set<KpiKey | 'businessType'>(['businessType']);
    
    KPI_GRID_LAYOUT.forEach(key => {
        if(key) headerSet.add(key)
    });
    
    // Ensure the dynamic KPI from the summary is also included if not already present
    if (processedData?.summary.dynamicKpiId) {
        headerSet.add(processedData.summary.dynamicKpiId);
    }
    
    // **KEY ENHANCEMENT**: Always include avg_premium_per_policy
    headerSet.add('avg_premium_per_policy');

    // Make sure we don't show the raw expense amount
    headerSet.delete('expense_amount_raw');


    return Array.from(headerSet);
  }, [processedData?.summary.dynamicKpiId]);


  return (
    <Card>
      <CardHeader>
        <CardTitle>详细数据表</CardTitle>
        <CardDescription>各业务线在核心指标上的详细数据，可排序</CardDescription>
      </CardHeader>
      <CardContent>
        <ScrollArea className="w-full whitespace-nowrap rounded-md border">
            <Table className="min-w-full">
                <TableHeader>
                <TableRow>
                    {headers.map(key => {
                      if (!key || (key !== 'businessType' && !KPIS[key])) return null;
                      return (
                        <TableHead key={key} className={key !== 'businessType' ? 'text-right' : 'sticky left-0 bg-background'}>
                            <Button variant="ghost" onClick={() => requestSort(key)} className="px-2">
                                {key === 'businessType' ? '业务类型' : KPIS[key as KpiKey]?.shortName || KPIS[key as KpiKey]?.name}
                                <ArrowUpDown className="ml-2 h-3 w-3" />
                            </Button>
                        </TableHead>
                      )
                    })}
                </TableRow>
                </TableHeader>
                <TableBody>
                {sortedData.length > 0 ? (
                    sortedData.map((row) => (
                    <TableRow key={row.businessType}>
                        {headers.map(key => {
                            if (!key || (key !== 'businessType' && !KPIS[key])) return null;
                            const kpiDef = (key !== 'businessType') && KPIS[key as KpiKey];
                            const isRatio = kpiDef && kpiDef.type === 'ratio';
                            const colorStyle = isRatio ? { color: getDynamicColorByVCR(row.vcr) } : {};

                            return (
                                <TableCell 
                                    key={key} 
                                    style={colorStyle}
                                    className={key !== 'businessType' ? 'text-right' : 'sticky left-0 bg-background font-medium'}>
                                    {key === 'businessType' 
                                        ? row.businessType 
                                        : formatKpiValue(row.kpis[key as KpiKey], key as KpiKey)
                                    }
                                </TableCell>
                            )
                        })}
                    </TableRow>
                    ))
                ) : (
                    <TableRow>
                    <TableCell colSpan={headers.length} className="h-24 text-center">
                        无可用数据
                    </TableCell>
                    </TableRow>
                )}
                </TableBody>
            </Table>
            <ScrollBar orientation="horizontal" />
        </ScrollArea>
      </CardContent>
    </Card>
  );
}
