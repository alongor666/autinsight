// src/components/dashboard/charts/custom-tooltip.tsx
"use client";

import { KPIS } from '@/lib/kpi-config';
import { formatKpiValue } from '@/lib/data';
import type { KpiKey } from '@/lib/types';
import { useDashboard } from '@/hooks/use-dashboard';

interface CustomTooltipProps {
  active?: boolean;
  payload?: any[];
  label?: string;
  primaryKpi?: KpiKey;
  formatter?: (value: number | string) => string;
  showExtraKpis?: boolean;
}

export const CustomTooltip = ({ active, payload, label, primaryKpi, formatter, showExtraKpis = true }: CustomTooltipProps) => {
  const { analysisMode } = useDashboard();
  if (active && payload && payload.length) {
    const data = payload[0].payload;
    const kpisToShow = data[analysisMode === 'pop' ? 'pop_kpis' : 'ytd_kpis'];

    const renderLine = (kpiId: KpiKey, value: number) => {
        const kpiDef = KPIS[kpiId];
        return (
            <div key={kpiId} className="grid grid-cols-2 items-center gap-x-2">
                <span className="text-muted-foreground">{kpiDef.name}:</span>
                <span className="font-bold text-right">{formatKpiValue(value, kpiId)}</span>
            </div>
        )
    }

    return (
      <div className="p-3 bg-background/90 border rounded-lg shadow-lg text-sm min-w-[250px] backdrop-blur-sm">
        <div className="font-bold mb-2 border-b pb-1">
          <p>{data.periodLabel || label}</p>
          {data.endDate && (
            <p className="text-xs font-normal text-muted-foreground">
              (截至 {data.endDate})
            </p>
          )}
        </div>
        <div className="space-y-1">
            {payload.map((p, i) => (
                <div key={i} className="grid grid-cols-2 items-center gap-x-2">
                    <div className="flex items-center">
                        <div className="w-2 h-2 rounded-full mr-2" style={{ backgroundColor: p.color || p.fill }}></div>
                        <span className="text-muted-foreground">{p.name}:</span>
                    </div>
                    <span className="font-bold text-right">{formatter ? formatter(p.value) : formatKpiValue(p.value, primaryKpi || 'premium_written')}</span>
                </div>
            ))}

            {(payload.length > 0 && primaryKpi && showExtraKpis) && <hr className="my-2" />}
            
            {showExtraKpis && kpisToShow && renderLine('marginal_contribution_amount', kpisToShow.marginal_contribution_amount)}
            {showExtraKpis && kpisToShow && renderLine('variable_cost_ratio', kpisToShow.variable_cost_ratio)}
        </div>
      </div>
    );
  }

  return null;
};
