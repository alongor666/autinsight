"use client";

import AiAnalysisTool from './ai-analysis-tool';
import { Button } from '@/components/ui/button';
import { RotateCcw } from 'lucide-react';
import type { InsuranceData } from '@/types';

interface DashboardHeaderProps {
  allData: InsuranceData[];
  filteredData: InsuranceData[];
  filters: { period: string; businessType: string };
  onReset: () => void;
}

export default function DashboardHeader({ allData, filteredData, filters, onReset }: DashboardHeaderProps) {
  return (
    <header className="sticky top-0 z-30 flex items-center justify-between h-16 px-4 md:px-6 bg-background/80 backdrop-blur-sm border-b">
      <h1 className="text-xl font-semibold text-primary">经营数据趋势</h1>
      <div className="flex items-center gap-4">
        <AiAnalysisTool 
          allData={allData}
          filteredData={filteredData}
          filters={filters}
        />
        <Button variant="outline" size="sm" onClick={onReset}>
          <RotateCcw className="mr-2 h-4 w-4" />
          重置
        </Button>
      </div>
    </header>
  );
}
