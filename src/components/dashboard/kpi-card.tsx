// src/components/dashboard/kpi-card.tsx
"use client";

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { ArrowDown, ArrowUp, Minus } from 'lucide-react';
import { KPIS } from '@/lib/kpi-config';
import { formatKpiValue, getComparisonMetrics } from '@/lib/data';
import type { KpiKey } from '@/lib/types';

interface KpiCardProps {
  kpiId: KpiKey;
  value: number;
  previousValue: number;
}

export default function KpiCard({ kpiId, value, previousValue }: KpiCardProps) {
  const kpi = KPIS[kpiId];
  if (!kpi) return null;

  const comparison = getComparisonMetrics(value, previousValue, kpiId);
  
  const colorClass = comparison.change === '新增'
    ? 'text-accent'
    : comparison.isBetter === null 
    ? 'text-muted-foreground'
    : comparison.isBetter 
    ? 'text-green-600' 
    : 'text-red-600';

  const TrendIcon = () => {
    // If the change is negligible, show a neutral icon.
    if (Math.abs(comparison.diff) < 1e-6) {
      return <Minus className="h-4 w-4 text-muted-foreground" />;
    }
    
    // Icon direction is based on the actual change (positive or negative).
    const Icon = comparison.diff > 0 ? ArrowUp : ArrowDown;
    
    // Icon color is based on business logic (is the change good or bad?).
     const iconColorClass = comparison.change === '新增'
      ? 'text-accent'
      : comparison.isBetter === null 
      ? 'text-muted-foreground'
      : comparison.isBetter 
      ? 'text-green-500' 
      : 'text-red-500';

    return <Icon className={`h-4 w-4 ${iconColorClass}`} />;
  };

  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <Card className="hover:border-primary/50 transition-colors duration-300">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">{kpi.name}</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{formatKpiValue(value, kpiId)}</div>
              <div className="flex items-center text-xs text-muted-foreground">
                <p className={`font-semibold ${colorClass}`}>
                    <span className="inline-flex items-center">
                        <TrendIcon />
                        {comparison.change}
                    </span>
                    <span className="ml-1 font-normal">{comparison.changePerc}</span>
                </p>
              </div>
            </CardContent>
          </Card>
        </TooltipTrigger>
        <TooltipContent align="end">
          <p className="font-bold">{kpi.name} ({kpi.unit})</p>
          <p>{kpi.description}</p>
          <hr className="my-1"/>
          <div className="grid grid-cols-2 gap-x-2 text-xs">
              <span>当期值:</span><span className="text-right">{formatKpiValue(value, kpiId)}</span>
              <span>对比值:</span><span className="text-right">{formatKpiValue(previousValue, kpiId)}</span>
          </div>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}
