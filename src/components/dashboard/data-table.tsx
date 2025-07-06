"use client";

import { useState, useMemo } from 'react';
import type { InsuranceData } from '@/types';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ArrowUpDown } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { formatCurrency, formatNumber } from '@/lib/data-utils';

interface DataTableProps {
  data: InsuranceData[];
}

type SortKey = keyof InsuranceData | '';

export default function DataTable({ data }: DataTableProps) {
  const [sortConfig, setSortConfig] = useState<{ key: SortKey; direction: 'ascending' | 'descending' }>({ key: '期间', direction: 'descending' });

  const sortedData = useMemo(() => {
    let sortableItems = [...data];
    if (sortConfig.key !== '') {
      sortableItems.sort((a, b) => {
        const aValue = a[sortConfig.key];
        const bValue = b[sortConfig.key];
        if (aValue < bValue) {
          return sortConfig.direction === 'ascending' ? -1 : 1;
        }
        if (aValue > bValue) {
          return sortConfig.direction === 'ascending' ? 1 : -1;
        }
        return 0;
      });
    }
    return sortableItems;
  }, [data, sortConfig]);

  const requestSort = (key: SortKey) => {
    let direction: 'ascending' | 'descending' = 'ascending';
    if (sortConfig.key === key && sortConfig.direction === 'ascending') {
      direction = 'descending';
    }
    setSortConfig({ key, direction });
  };

  const headers: { key: SortKey; label: string, isNumeric?: boolean }[] = [
    { key: '期间', label: '期间' },
    { key: '业务类型', label: '业务类型' },
    { key: '保费收入', label: '保费收入', isNumeric: true },
    { key: '赔付支出', label: '赔付支出', isNumeric: true },
    { key: '新单件数', label: '新单件数', isNumeric: true },
    { key: '客户满意度', label: '客户满意度', isNumeric: true },
  ];

  return (
    <Card>
      <CardHeader>
        <CardTitle>详细数据表</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                {headers.map(header => (
                  <TableHead key={header.key} className={header.isNumeric ? 'text-right' : ''}>
                    <Button
                      variant="ghost"
                      onClick={() => requestSort(header.key)}
                    >
                      {header.label}
                      <ArrowUpDown className="ml-2 h-4 w-4" />
                    </Button>
                  </TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {sortedData.length > 0 ? (
                sortedData.map((row, index) => (
                  <TableRow key={index}>
                    <TableCell>{row['期间']}</TableCell>
                    <TableCell>{row['业务类型']}</TableCell>
                    <TableCell className="text-right">{formatCurrency(row['保费收入'])}</TableCell>
                    <TableCell className="text-right">{formatCurrency(row['赔付支出'])}</TableCell>
                    <TableCell className="text-right">{formatNumber(row['新单件数'])}</TableCell>
                    <TableCell className="text-right">{formatNumber(row['客户满意度'], 1)}</TableCell>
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
        </div>
      </CardContent>
    </Card>
  );
}
