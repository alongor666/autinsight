// src/components/dashboard/kpi-card.tsx
"use client";

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { ArrowDown, ArrowUp, Minus } from 'lucide-react';
import { KPIS } from '@/lib/kpi-config';
import { formatKpiValue, getComparisonMetrics } from '@/lib/data';
import type { KpiKey, KpiValues } from '@/lib/types';
import { getKpiCardStatus } from '@/lib/colors';
import { cn } from '@/lib/utils';


interface KpiCardProps {
  kpiId: KpiKey;
  value: number;
  previousValue: number;
  allKpis: KpiValues;
}

export default function KpiCard({ kpiId, value, previousValue, allKpis }: KpiCardProps) {
  const kpi = KPIS[kpiId];
  if (!kpi) return null;

  const comparison = getComparisonMetrics(value, previousValue, kpiId);
  
  // Trend color: Green for better, Red for worse
  const trendColorClass = comparison.change === '新增'
    ? 'text-accent-foreground'
    : comparison.isBetter === null 
    ? 'text-muted-foreground'
    : comparison.isBetter 
    ? 'text-emerald-500' // Green for trend
    : 'text-red-500'; // Red for trend

  // Status background color
  const status = getKpiCardStatus(kpiId, allKpis);
  const statusBgClass = {
    'excellent': 'bg-emerald-50 text-emerald-900 border-emerald-200 hover:border-emerald-400',
    'healthy': 'bg-sky-50 text-sky-900 border-sky-200 hover:border-sky-400',
    'warning': 'bg-amber-50 text-amber-900 border-amber-200 hover:border-amber-400',
    'danger': 'bg-rose-50 text-rose-900 border-rose-200 hover:border-rose-400',
    'neutral': 'hover:border-primary/50'
  }[status];

  const TrendIcon = () => {
    if (Math.abs(comparison.diff) < 1e-6 && comparison.change !== '新增') {
      return <Minus className="h-4 w-4 text-muted-foreground" />;
    }
    
    const Icon = comparison.diff > 0 ? ArrowUp : ArrowDown;
    
     const iconColorClass = comparison.change === '新增'
      ? 'text-accent-foreground/80'
      : comparison.isBetter === null 
      ? 'text-muted-foreground'
      : comparison.isBetter 
      ? 'text-emerald-500' 
      : 'text-red-500';

    return <Icon className={`h-4 w-4 ${iconColorClass}`} />;
  };
  
  const showUnitInTitle = kpi.type === 'amount' || kpi.type === 'count' || kpi.type === 'average';

  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <Card className={cn("transition-colors duration-300", statusBgClass)}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-current/70">
                {kpi.name}
                {showUnitInTitle && <span className="ml-1 font-normal text-current/50">({kpi.unit})</span>}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{formatKpiValue(value, kpiId)}</div>
              <div className="flex items-center text-xs">
                <p className={cn("font-semibold", trendColorClass)}>
                    <span className="inline-flex items-center">
                        <TrendIcon />
                        {comparison.change}
                    </span>
                    <span className="ml-1 font-normal text-current/60">{comparison.changePerc}</span>
                </p>
              </div>
            </CardContent>
          </Card>
        </TooltipTrigger>
        <TooltipContent align="end">
          <p className="font-bold">{kpi.name} ({kpi.unit})</p>
          <p className="max-w-xs text-muted-foreground text-xs">{kpi.description}</p>
          <hr className="my-1"/>
          <div className="grid grid-cols-2 gap-x-2 text-xs">
              <span>当期值:</span><span className="text-right">{formatKpiValue(value, kpiId)}</span>
              <span>对比值:</span><span className="text-right">{formatKpiValue(previousValue, kpiId)}</span>
              {kpiId === 'premium_achievement_rate' && (
                  <>
                    <span>时间进度:</span><span className="text-right">{formatKpiValue(allKpis.time_progress, 'time_progress')}</span>
                  </>
              )}
          </div>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}
