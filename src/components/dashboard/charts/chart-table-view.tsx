// src/components/dashboard/charts/chart-table-view.tsx
"use client";

import { useState, useMemo } from 'react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area';
import { ArrowUpDown } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { formatKpiValue } from '@/lib/data';
import { KPIS } from '@/lib/kpi-config';
import type { KpiKey, ProcessedBusinessData } from '@/lib/types';
import { getDynamicColorByVCR } from '@/lib/colors';

interface ChartTableViewProps {
  data: Partial<ProcessedBusinessData>[];
  columns: KpiKey[] | 'all';
  defaultSortKey: KpiKey;
  customCellRender?: {
    [key in KpiKey]?: (value: any) => React.ReactNode;
  }
}

export default function ChartTableView({ data, columns, defaultSortKey, customCellRender }: ChartTableViewProps) {
  const [sortConfig, setSortConfig] = useState<{ key: KpiKey | 'businessType'; direction: 'asc' | 'desc' }>({ key: defaultSortKey, direction: 'desc' });

  const sortedData = useMemo(() => {
    if (!data) return [];
    
    const dataToSort = [...data];
    
    dataToSort.sort((a, b) => {
        let aValue: string | number | undefined, bValue: string | number | undefined;

        if (sortConfig.key === 'businessType') {
            aValue = a.businessType;
            bValue = b.businessType;
        } else {
            // Support both direct kpis object and nested kpis object
            aValue = a.kpis?.[sortConfig.key as KpiKey] ?? (a as any)[sortConfig.key];
            bValue = b.kpis?.[sortConfig.key as KpiKey] ?? (b as any)[sortConfig.key];
        }

        if (aValue === undefined || aValue === null) aValue = sortConfig.direction === 'asc' ? Infinity : -Infinity;
        if (bValue === undefined || bValue === null) bValue = sortConfig.direction === 'asc' ? Infinity : -Infinity;

        if (aValue < bValue) return sortConfig.direction === 'asc' ? -1 : 1;
        if (aValue > bValue) return sortConfig.direction === 'asc' ? 1 : -1;
        return 0;
    });

    return dataToSort;
  }, [data, sortConfig]);

  const requestSort = (key: KpiKey | 'businessType') => {
    let direction: 'asc' | 'desc' = 'desc';
    if (sortConfig.key === key && sortConfig.direction === 'desc') {
      direction = 'asc';
    }
    setSortConfig({ key, direction });
  };
  
  const headers = useMemo(() => {
    if (columns === 'all') {
        return ['businessType', ...Object.keys(KPIS)] as (KpiKey | 'businessType')[];
    }
    return columns as (KpiKey | 'businessType')[];
  }, [columns]);


  return (
    <div className="h-[400px] relative">
      <ScrollArea className="h-full w-full whitespace-nowrap rounded-md border">
          <Table className="min-w-full">
              <TableHeader className="sticky top-0 bg-background z-10">
              <TableRow>
                  {headers.map(key => {
                    if (!key || (key !== 'businessType' && !KPIS[key])) return null;
                    const kpiDef = KPIS[key as KpiKey];
                    return (
                      <TableHead key={key} className={key !== 'businessType' ? 'text-right' : 'sticky left-0 bg-background'}>
                          <Button variant="ghost" onClick={() => requestSort(key)} className="px-2">
                              {key === 'businessType' ? '业务类型' : kpiDef?.shortName || kpiDef?.name}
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
                          const colorStyle = (isRatio && row.vcr) ? { color: getDynamicColorByVCR(row.vcr) } : {};

                          const value = key === 'businessType' ? row.businessType : (row.kpis?.[key as KpiKey] ?? (row as any)[key]);
                          const renderer = (customCellRender && key in customCellRender) ? customCellRender[key as KpiKey] : null;

                          return (
                              <TableCell 
                                  key={key} 
                                  style={colorStyle}
                                  className={key !== 'businessType' ? 'text-right' : 'sticky left-0 bg-background font-medium'}>
                                  {renderer ? renderer(value) : (key === 'businessType' ? value : formatKpiValue(value, key as KpiKey))}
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
    </div>
  );
}
