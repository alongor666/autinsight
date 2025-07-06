"use client";

import { useState, useMemo } from 'react';
import type { InsuranceData } from '@/types';
import { parseCsv } from '@/lib/csv';
import DataUpload from './data-upload';
import DashboardHeader from './dashboard-header';
import Filters from './filters';
import KpiGrid from './kpi-grid';
import DataTable from './data-table';
import TrendChart from './charts/trend-chart';
import ContributionChart from './charts/contribution-chart';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';

export default function DashboardClient() {
  const [data, setData] = useState<InsuranceData[]>([]);
  const [filters, setFilters] = useState({ period: 'all', businessType: 'all' });
  const [error, setError] = useState<string | null>(null);

  const handleDataUpload = (csvText: string) => {
    try {
      const parsedData = parseCsv(csvText);
      if (parsedData.length === 0) {
        setError("无法解析CSV文件或文件为空。请检查文件格式。");
        setData([]);
      } else {
        setData(parsedData);
        setError(null);
      }
    } catch (e) {
      setError("解析CSV文件时发生错误。");
      setData([]);
    }
  };

  const handleReset = () => {
    setData([]);
    setFilters({ period: 'all', businessType: 'all' });
    setError(null);
  }

  const { uniquePeriods, uniqueBusinessTypes } = useMemo(() => {
    if (data.length === 0) return { uniquePeriods: [], uniqueBusinessTypes: [] };
    const periods = new Set(data.map(item => item['期间']));
    const businessTypes = new Set(data.map(item => item['业务类型']));
    return {
      uniquePeriods: ['all', ...Array.from(periods)],
      uniqueBusinessTypes: ['all', ...Array.from(businessTypes)],
    };
  }, [data]);

  const filteredData = useMemo(() => {
    return data.filter(item => {
      const periodMatch = filters.period === 'all' || item['期间'] === filters.period;
      const businessTypeMatch = filters.businessType === 'all' || item['业务类型'] === filters.businessType;
      return periodMatch && businessTypeMatch;
    });
  }, [data, filters]);

  if (data.length === 0) {
    return <DataUpload onUpload={handleDataUpload} error={error} />;
  }

  return (
    <div className="flex flex-col h-full">
      <DashboardHeader 
        allData={data} 
        filteredData={filteredData}
        filters={filters}
        onReset={handleReset}
      />
      <main className="flex-1 overflow-y-auto p-4 md:p-6 lg:p-8 space-y-6">
        <Filters
          filters={filters}
          setFilters={setFilters}
          periods={uniquePeriods}
          businessTypes={uniqueBusinessTypes}
        />
        <KpiGrid data={filteredData} />
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
          <div className="lg:col-span-3">
             <TrendChart data={filteredData} />
          </div>
          <div className="lg:col-span-2">
            <ContributionChart data={filteredData} />
          </div>
        </div>
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
            <Card>
                <CardHeader>
                    <CardTitle>比率分析图表</CardTitle>
                </CardHeader>
                <CardContent className="h-[300px] flex items-center justify-center">
                    <Skeleton className="w-full h-full" />
                </CardContent>
            </Card>
            <Card>
                <CardHeader>
                    <CardTitle>排名图表</CardTitle>
                </CardHeader>
                <CardContent className="h-[300px] flex items-center justify-center">
                    <Skeleton className="w-full h-full" />
                </CardContent>
            </Card>
        </div>
        <DataTable data={filteredData} />
      </main>
    </div>
  );
}
